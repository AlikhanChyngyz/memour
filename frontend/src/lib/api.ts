// Browser-side calls to the FastAPI backend, through the /api rewrite in next.config.ts.

export type User = {
  id: number;
  username: string;
  email: string | null;
  phone: string | null;
  created_at: string;
};

/** Field name -> message, plus "form" for errors that aren't about one field. */
export type FormErrors = Partial<Record<string, string>>;

export type Result<T> = { ok: true; data: T } | { ok: false; errors: FormErrors };

type ValidationIssue = { loc: (string | number)[]; msg: string };

const TAKEN: Record<string, string> = {
  username: "This username is taken.",
  email: "An account with this email already exists.",
  phone: "An account with this phone number already exists.",
};

/** Turns the backend's 401 / 409 / 422 responses into messages per field. */
async function toErrors(res: Response): Promise<FormErrors> {
  const body = await res.json().catch(() => null);
  const detail = body?.detail;

  if (res.status === 409 && Array.isArray(detail?.fields)) {
    const errors: FormErrors = {};
    for (const f of detail.fields as string[]) errors[f] = TAKEN[f];
    if (!detail.fields.length) errors.form = "That's already registered. Try again.";
    return errors;
  }
  if (res.status === 422 && Array.isArray(detail)) {
    const errors: FormErrors = {};
    for (const issue of detail as ValidationIssue[]) {
      const field = issue.loc.length > 1 ? String(issue.loc[1]) : "form";
      const msg = issue.msg.replace(/^Value error, /, "");
      const key = field === "form" && /match/i.test(msg) ? "password_confirm" : field;
      errors[key] ??= msg;
    }
    return errors;
  }
  if (typeof detail === "string") return { form: detail };
  return { form: "Something went wrong. Try again." };
}

export async function post<T>(path: string, body: unknown): Promise<Result<T>> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    return { ok: false, errors: { form: "Can't reach the server. Check your connection." } };
  }
  if (!res.ok) return { ok: false, errors: await toErrors(res) };
  return { ok: true, data: res.status === 204 ? (undefined as T) : await res.json() };
}
