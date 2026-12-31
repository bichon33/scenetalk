import { timingSafeEqual } from "node:crypto";

/** Entirely inert when APP_ACCESS_CODE is unset — every function below is a no-op/always-true in that case. */
export const ACCESS_CODE_COOKIE = "scenunion_access_code";

export function isAccessCodeEnabled(): boolean {
  return Boolean(process.env.APP_ACCESS_CODE?.trim());
}

/** Constant-time compare so a wrong guess can't be narrowed down via response timing. */
export function verifyAccessCode(candidate: string | null | undefined): boolean {
  const expected = process.env.APP_ACCESS_CODE?.trim();
  if (!expected) return true;
  if (typeof candidate !== "string" || candidate.length === 0) return false;

  const expectedBuf = Buffer.from(expected);
  const candidateBuf = Buffer.from(candidate);
  if (candidateBuf.length !== expectedBuf.length) {
    // Compare against a same-length dummy anyway, so a length mismatch doesn't
    // short-circuit before any constant-time comparison runs.
    timingSafeEqual(candidateBuf, Buffer.alloc(candidateBuf.length));
    return false;
  }
  return timingSafeEqual(candidateBuf, expectedBuf);
}
