import type { Metadata } from "next";

import { AuthHeading } from "@/components/auth/auth-heading";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in · memour" };

export default function LoginPage() {
  return (
    <>
      <AuthHeading title="Log in" />
      <LoginForm />
    </>
  );
}
