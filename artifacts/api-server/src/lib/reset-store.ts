import crypto from "crypto";

interface ResetEntry {
  id_taikhoan: number;
  expires: Date;
}

const resetStore = new Map<string, ResetEntry>();

export function createResetToken(id_taikhoan: number): string {
  const token = crypto.randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + 15 * 60 * 1000);
  resetStore.set(token, { id_taikhoan, expires });
  return token;
}

export function consumeResetToken(token: string): number | null {
  const entry = resetStore.get(token);
  if (!entry) return null;
  if (new Date() > entry.expires) {
    resetStore.delete(token);
    return null;
  }
  resetStore.delete(token);
  return entry.id_taikhoan;
}
