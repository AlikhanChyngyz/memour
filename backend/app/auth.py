"""Registration, login, logout, and the current-user dependency."""

from datetime import UTC, datetime, timedelta
from typing import Annotated

import phonenumbers
from fastapi import APIRouter, Cookie, Depends, HTTPException, Response, status
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator
from sqlalchemy import delete, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session as DbSession

from app.config import settings
from app.db import get_db
from app.models import Session, User
from app.security import hash_password, hash_token, new_session_token, verify_password

router = APIRouter(prefix="/auth", tags=["auth"])

USERNAME_PATTERN = r"^[A-Za-z0-9_.]{3,30}$"


# ---------- request and response bodies ----------


class RegisterIn(BaseModel):
    username: str = Field(pattern=USERNAME_PATTERN, description="3-30 letters, digits, _ or .")
    email: EmailStr | None = None
    phone: str | None = Field(None, description="With country code, e.g. +1 555 123 4567")
    password: str = Field(min_length=8, max_length=128)
    password_confirm: str

    @field_validator("phone")
    @classmethod
    def normalize_phone(cls, v: str | None) -> str | None:
        if v is None:
            return None
        try:
            number = phonenumbers.parse(v, None)  # None: the country code must be in the number
        except phonenumbers.NumberParseException:
            raise ValueError("Enter the number with its country code, e.g. +1 555 123 4567")
        if not phonenumbers.is_valid_number(number):
            raise ValueError("This isn't a valid phone number")
        return phonenumbers.format_number(number, phonenumbers.PhoneNumberFormat.E164)

    @model_validator(mode="after")
    def check(self) -> "RegisterIn":
        if (self.email is None) == (self.phone is None):
            raise ValueError("Give either an email or a phone number")
        if self.password != self.password_confirm:
            raise ValueError("Passwords don't match")
        return self


class LoginIn(BaseModel):
    username: str
    password: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    username: str
    email: str | None
    phone: str | None
    created_at: datetime


# ---------- sessions ----------


def _start_session(db: DbSession, response: Response, user: User) -> None:
    token = new_session_token()
    now = datetime.now(UTC)
    db.execute(delete(Session).where(Session.user_id == user.id, Session.expires_at <= now))
    db.add(Session(user_id=user.id, token_hash=hash_token(token), expires_at=now + timedelta(days=settings.session_days)))
    db.commit()
    response.set_cookie(
        settings.session_cookie_name,
        token,
        max_age=settings.session_days * 86400,
        httponly=True,
        secure=settings.cookie_secure,
        samesite="lax",
        path="/",
    )


def _session_from_cookie(db: DbSession, token: str | None) -> Session | None:
    if not token:
        return None
    return db.scalar(
        select(Session).where(Session.token_hash == hash_token(token), Session.expires_at > datetime.now(UTC))
    )


def current_user(
    db: Annotated[DbSession, Depends(get_db)],
    token: Annotated[str | None, Cookie(alias=settings.session_cookie_name)] = None,
) -> User:
    """Dependency for routes that need a logged-in user. Responds 401 otherwise."""
    session = _session_from_cookie(db, token)
    user = db.get(User, session.user_id) if session else None
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not logged in")
    return user


# ---------- routes ----------


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(body: RegisterIn, response: Response, db: Annotated[DbSession, Depends(get_db)]) -> UserOut:
    """Create an account and log it in."""
    email = body.email.lower() if body.email else None
    checks = {"username": func.lower(User.username) == body.username.lower()}
    if email:
        checks["email"] = func.lower(User.email) == email
    if body.phone:
        checks["phone"] = User.phone == body.phone
    taken = [field for field, clause in checks.items() if db.scalar(select(User.id).where(clause)) is not None]
    if taken:
        raise HTTPException(status.HTTP_409_CONFLICT, {"message": "Already registered", "fields": taken})

    user = User(username=body.username, email=email, phone=body.phone, password_hash=hash_password(body.password))
    db.add(user)
    try:
        db.flush()
    except IntegrityError:  # someone registered the same name between the check and the insert
        db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, {"message": "Already registered", "fields": []})
    _start_session(db, response, user)
    return UserOut.model_validate(user)


@router.post("/login")
def login(body: LoginIn, response: Response, db: Annotated[DbSession, Depends(get_db)]) -> UserOut:
    user = db.scalar(select(User).where(func.lower(User.username) == body.username.lower()))
    ok, new_hash = verify_password(body.password, user.password_hash if user else None)
    if not ok or user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Wrong username or password")
    if new_hash:
        user.password_hash = new_hash
    _start_session(db, response, user)
    return UserOut.model_validate(user)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    response: Response,
    db: Annotated[DbSession, Depends(get_db)],
    token: Annotated[str | None, Cookie(alias=settings.session_cookie_name)] = None,
) -> None:
    session = _session_from_cookie(db, token)
    if session:
        db.delete(session)
        db.commit()
    response.delete_cookie(settings.session_cookie_name, path="/")


@router.get("/me")
def me(user: Annotated[User, Depends(current_user)]) -> UserOut:
    return UserOut.model_validate(user)
