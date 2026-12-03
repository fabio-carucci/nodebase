import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const VERSION = "v1";
const IV_BYTES = 12;
const TAG_BYTES = 16;

// Read on every call, not at import: the build imports this module and must
// not require the key.
const getKey = () => {
  const raw = process.env.ENCRYPTION_KEY;
  if (!raw) throw new Error("ENCRYPTION_KEY is not set");

  const key = Buffer.from(raw, "base64");
  if (key.length !== 32) {
    throw new Error("ENCRYPTION_KEY must be 32 bytes, base64-encoded");
  }

  return key;
};

export const encrypt = (plaintext: string) => {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, getKey(), iv);
  const data = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return [VERSION, iv, tag, data]
    .map((part) => (typeof part === "string" ? part : part.toString("base64")))
    .join(":");
};

export const decrypt = (payload: string) => {
  const [version, iv, tag, data] = payload.split(":");
  const ivBuffer = Buffer.from(iv ?? "", "base64");
  const tagBuffer = Buffer.from(tag ?? "", "base64");

  // Without a fixed length GCM also accepts a truncated tag, which makes a
  // forged value easier to get past authentication.
  if (
    version !== VERSION ||
    ivBuffer.length !== IV_BYTES ||
    tagBuffer.length !== TAG_BYTES ||
    !data
  ) {
    throw new Error("Unsupported encrypted value");
  }

  const decipher = createDecipheriv(ALGORITHM, getKey(), ivBuffer, {
    authTagLength: TAG_BYTES,
  });
  decipher.setAuthTag(tagBuffer);

  return Buffer.concat([
    decipher.update(Buffer.from(data, "base64")),
    decipher.final(),
  ]).toString("utf8");
};
