"use client";

import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";

import { FormError } from "@/components/auth/auth-heading";
import { FieldTile, FormCard, submitClass, tileClass, TileError, tileInputClass, tileLabelClass } from "@/components/auth/form-card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { post, type FormErrors, type User } from "@/lib/api";
import { cn } from "@/lib/utils";
import { COUNTRIES, guessCountry } from "./countries";

type Contact = "email" | "phone";

const USERNAME = /^[A-Za-z0-9_.]{3,30}$/;

const noSubscribe = () => () => {};

export function RegisterForm() {
  const router = useRouter();
  const [contact, setContact] = useState<Contact>("email");
  const [picked, setCountry] = useState<CountryCode | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [pending, setPending] = useState(false);

  // Until they pick one, use the country from the browser's language (US on the server).
  const guessed = useSyncExternalStore<CountryCode>(noSubscribe, () => guessCountry() ?? "US", () => "US");
  const country = picked ?? guessed;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const get = (k: string) => String(form.get(k) ?? "");
    const username = get("username").trim();
    const password = get("password");
    const passwordConfirm = get("password_confirm");

    const found: FormErrors = {};
    if (!USERNAME.test(username)) found.username = "Use 3 to 30 letters, numbers, _ or .";

    let email: string | null = null;
    let phone: string | null = null;
    if (contact === "email") {
      email = get("email").trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) found.email = "Enter a valid email address.";
    } else {
      const parsed = parsePhoneNumberFromString(get("phone"), country);
      if (parsed?.isValid()) phone = parsed.number;
      else found.phone = "Enter a valid phone number for the country you picked.";
    }

    if (password.length < 8) found.password = "Use at least 8 characters.";
    else if (password.length > 128) found.password = "Use 128 characters or fewer.";
    if (passwordConfirm !== password) found.password_confirm = "Passwords don't match.";

    if (Object.keys(found).length) return setErrors(found);

    setPending(true);
    const result = await post<User>("/auth/register", {
      username,
      email,
      phone,
      password,
      password_confirm: passwordConfirm,
    });
    if (!result.ok) {
      setErrors(result.errors);
      setPending(false);
      return;
    }
    router.replace("/");
    router.refresh();
  }

  const selected = COUNTRIES.find((c) => c.code === country);

  return (
    <form onSubmit={onSubmit} noValidate>
      <FormError message={errors.form} />
      <FormCard>
        <FieldTile label="Username" name="username" autoComplete="username" autoCapitalize="none"
          spellCheck={false} error={errors.username} />

        <fieldset className="grid grid-cols-2 gap-1 rounded-[20px] bg-white/5 p-1 shadow-[inset_0_0_0_1px_#ffffff1a]">
          <legend className="sr-only">Sign up with</legend>
          {(["email", "phone"] as const).map((option) => (
            <label
              key={option}
              className={cn(
                "flex h-9 cursor-pointer items-center justify-center rounded-2xl text-sm font-medium transition-[background-color,color,box-shadow] duration-150",
                "has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                contact === option
                  ? "bg-primary text-primary-foreground shadow-[inset_0_1px_0_#ffffff8c]"
                  : "hover:bg-white/8",
              )}
            >
              <input
                type="radio"
                name="contact"
                value={option}
                checked={contact === option}
                onChange={() => {
                  setContact(option);
                  setErrors((prev) => ({ ...prev, email: undefined, phone: undefined }));
                }}
                className="sr-only"
              />
              {option === "email" ? "Email" : "Phone"}
            </label>
          ))}
        </fieldset>

        {contact === "email" ? (
          <FieldTile label="Email" name="email" type="email" autoComplete="email" spellCheck={false}
            error={errors.email} />
        ) : (
          // Not a <label>: it holds two controls (country and number), so the label points at the number.
          <div className={tileClass} data-invalid={!!errors.phone || undefined}>
            <label htmlFor="phone" className={tileLabelClass}>
              Phone number
            </label>
            <div className="flex items-center gap-2">
              <Select
                value={country}
                onValueChange={(v) => v && setCountry(v as CountryCode)}
                items={COUNTRIES.map((c) => ({ value: c.code, label: `${c.flag} ${c.name} ${c.dial}` }))}
              >
                <SelectTrigger bare aria-label="Country code" className="h-[22px] shrink-0 gap-1 text-[15px]">
                  <SelectValue>{() => (selected ? `${selected.flag} ${selected.dial}` : "")}</SelectValue>
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false} align="start" sideOffset={14} className="max-h-80 min-w-72">
                  {COUNTRIES.map((c) => (
                    <SelectItem key={c.code} value={c.code}>
                      <span aria-hidden="true">{c.flag}</span>
                      <span className="flex-1">{c.name}</span>
                      <span className="text-muted-foreground">{c.dial}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <input
                id="phone"
                name="phone"
                type="tel"
                autoComplete="tel-national"
                aria-invalid={!!errors.phone || undefined}
                aria-describedby={errors.phone ? "phone-error" : undefined}
                className={tileInputClass}
              />
            </div>
            <TileError id="phone-error" message={errors.phone} />
          </div>
        )}

        <FieldTile label="Password" name="password" type="password" autoComplete="new-password"
          error={errors.password} />
        <FieldTile label="Confirm password" name="password_confirm" type="password" autoComplete="new-password"
          error={errors.password_confirm} />

        <Button type="submit" disabled={pending} className={submitClass}>
          {pending ? "Creating account…" : "Create account"}
        </Button>
      </FormCard>
      <p className="mt-4 text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-foreground underline underline-offset-4">
          Log in
        </Link>
      </p>
    </form>
  );
}
