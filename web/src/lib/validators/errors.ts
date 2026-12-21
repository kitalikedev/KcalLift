import type { ZodError } from "zod";

export type FieldErrors = Record<string, string>;

export function zodIssuesToFieldErrors(error: ZodError): FieldErrors {
  const next: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "");
    if (key && !next[key]) {
      next[key] = issue.message;
    }
  }
  return next;
}
