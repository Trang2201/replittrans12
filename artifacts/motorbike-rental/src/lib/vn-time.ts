const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

/**
 * Convert any Date or ISO string → "yyyy-MM-ddTHH:mm" in Vietnam timezone (UTC+7).
 * Use as `value` for <input type="datetime-local">.
 */
export function toVNInput(date: Date | string | null | undefined): string {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  if (isNaN(d.getTime())) return "";
  const vn = new Date(d.getTime() + VN_OFFSET_MS);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${vn.getUTCFullYear()}-${pad(vn.getUTCMonth() + 1)}-${pad(vn.getUTCDate())}T${pad(vn.getUTCHours())}:${pad(vn.getUTCMinutes())}`;
}

/**
 * Parse a "yyyy-MM-ddTHH:mm" string as Vietnam time (UTC+7) → UTC Date.
 * Use when reading back from <input type="datetime-local">.
 */
export function fromVNInput(s: string | null | undefined): Date {
  if (!s) return new Date(NaN);
  return new Date(`${s}:00+07:00`);
}

/**
 * Current Vietnam time as "yyyy-MM-ddTHH:mm" string.
 * Use as `min` for date pickers.
 */
export function vnNowInput(): string {
  return toVNInput(new Date());
}
