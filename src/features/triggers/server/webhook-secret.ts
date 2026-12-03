import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export const generateWebhookSecret = () =>
  randomBytes(32).toString("base64url");

const digest = (value: string) => createHash("sha256").update(value).digest();

/** Constant time; hashing first lets secrets of any length be compared. */
export const secretsMatch = (given: string | null, expected: string) =>
  given !== null && timingSafeEqual(digest(given), digest(expected));
