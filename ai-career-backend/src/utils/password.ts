import crypto from "crypto";

const KEY_LEN = 64;

/** Hash a plaintext password with a random 16-byte salt using Node scrypt. */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, KEY_LEN).toString("hex");
  return `${salt}:${derived}`;
}

/** Verify a plaintext password against a stored `salt:hash` string. */
export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, hashHex] = parts;
  if (!salt || !hashHex) return false;

  const derived = crypto.scryptSync(password, salt, KEY_LEN);
  const storedBuf = Buffer.from(hashHex, "hex");
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

/** Validate basic email format and minimum password strength. */
export function validateCredentials(params: {
  name?: string;
  email: string;
  password: string;
  requireName?: boolean;
}): string | null {
  if (params.requireName && !params.name?.trim()) {
    return "Name is required";
  }
  const email = params.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return "Please enter a valid email address";
  }
  if (!params.password || params.password.length < 6) {
    return "Password must be at least 6 characters";
  }
  return null;
}

/** Generate a raw reset token and its SHA-256 hash for safe DB storage. */
export function createResetToken(): { rawToken: string; tokenHash: string } {
  const rawToken = crypto.randomBytes(32).toString("hex");
  return {
    rawToken,
    tokenHash: hashResetToken(rawToken),
  };
}

/** Hash an incoming reset token with SHA-256. */
export function hashResetToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}
