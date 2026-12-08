import "server-only";

import { cookies } from "next/headers";

import type { User } from "@/lib/api";

const API_URL = process.env.API_URL ?? "http://localhost:8000";

/** Calls the backend from the server, passing along the visitor's cookies. */
export async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  const cookieHeader = (await cookies()).toString();
  return fetch(`${API_URL}${path}`, {
    ...init,
    cache: "no-store",
    headers: { ...init?.headers, cookie: cookieHeader },
  });
}

/** The logged-in user, or null. Reads cookies, so render it inside <Suspense>. */
export async function getCurrentUser(): Promise<User | null> {
  try {
    const res = await apiFetch("/auth/me");
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}
