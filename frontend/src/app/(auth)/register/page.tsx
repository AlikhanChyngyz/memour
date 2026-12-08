import type { Metadata } from "next";

import { AuthHeading } from "@/components/auth/auth-heading";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Create account · memour" };

export default function RegisterPage() {
  return (
    <>
      <AuthHeading title="Sign up" />
      <RegisterForm />
    </>
  );
}
