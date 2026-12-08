"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { FormError } from "@/components/auth/auth-heading";
import { FieldTile, FormCard, submitClass } from "@/components/auth/form-card";
import { Button } from "@/components/ui/button";
import { post, type FormErrors, type User } from "@/lib/api";

export function LoginForm() {
  const router = useRouter();
  const [errors, setErrors] = useState<FormErrors>({});
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const username = String(form.get("username") ?? "").trim();
    const password = String(form.get("password") ?? "");

    const missing: FormErrors = {};
    if (!username) missing.username = "Enter your username.";
    if (!password) missing.password = "Enter your password.";
    if (Object.keys(missing).length) return setErrors(missing);

    setPending(true);
    const result = await post<User>("/auth/login", { username, password });
    if (!result.ok) {
      setErrors(result.errors);
      setPending(false);
      return;
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <FormError message={errors.form} />
      <FormCard>
        <FieldTile label="Username" name="username" autoComplete="username" autoCapitalize="none"
          spellCheck={false} error={errors.username} />
        <FieldTile label="Password" name="password" type="password" autoComplete="current-password"
          error={errors.password} />
        <Button type="submit" disabled={pending} className={submitClass}>
          {pending ? "Logging in…" : "Log in"}
        </Button>
      </FormCard>
      <p className="mt-4 text-sm text-muted-foreground">
        No account yet?{" "}
        <Link href="/register" className="font-medium text-foreground underline underline-offset-4">
          Create one
        </Link>
      </p>
    </form>
  );
}
