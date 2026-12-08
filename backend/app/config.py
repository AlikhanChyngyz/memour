from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """App settings, read from environment variables or backend/.env."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql+psycopg://memour:memour@localhost:5432/memour"
    cors_origins: list[str] = ["http://localhost:3000"]

    session_cookie_name: str = "memour_session"
    session_days: int = 30
    # Send the session cookie over HTTPS only. Must be true once deployed.
    cookie_secure: bool = False


settings = Settings()
