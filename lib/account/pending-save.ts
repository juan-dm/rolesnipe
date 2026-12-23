/**
 * The job someone pressed Save on before signing in. Google sign-in leaves our
 * site and comes back, so the job waits in this tab's sessionStorage, next to
 * the page to return to (lib/safe-redirect.ts), and /auth/callback saves it.
 * No React and no browser calls here, so it is tested on its own
 * (tests/account/pending-save.test.ts).
 */
import { safeHttpUrl, type PublicJob } from "../public/jobs";

export type PendingSave = Pick<PublicJob, "id" | "title" | "company_name" | "company_slug" | "url">;

/** sessionStorage key that carries the job from the sign-up panel to /auth/callback. */
export const PENDING_SAVE_KEY = "rolesnipe:save";

/** The text to store: only the fields a save needs, whatever else the job object holds. */
export function writePendingSave({ id, title, company_name, company_slug, url }: PendingSave): string {
  return JSON.stringify({ id, title, company_name, company_slug, url });
}

/** Reads that text back, or null when there is none or it isn't a job we could save. */
export function readPendingSave(text: string | null): PendingSave | null {
  if (!text) return null;
  let value: Partial<Record<keyof PendingSave, unknown>> | null;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof value !== "object" || value === null) return null;
  const { id, title, company_name, company_slug, url } = value;
  if (typeof id !== "number" || !Number.isSafeInteger(id) || id <= 0) return null;
  if (typeof title !== "string" || !title || typeof company_name !== "string" || !company_name) return null;
  if (typeof company_slug !== "string" || typeof url !== "string" || !safeHttpUrl(url)) return null;
  return { id, title, company_name, company_slug, url };
}
