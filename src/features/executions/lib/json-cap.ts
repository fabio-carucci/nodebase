import type { Prisma } from "@/generated/prisma/client";

import { redactSecrets } from "./redact-secrets";

const MAX_BYTES = 32_768;

/**
 * Prepares run data for storage: secrets masked, and values over the limit
 * replaced by a marker with their size.
 */
export const capJson = (
  value: unknown,
  maxBytes = MAX_BYTES,
): Prisma.InputJsonValue | null => {
  const json = JSON.stringify(redactSecrets(value));
  if (json === undefined) return null;

  const bytes = Buffer.byteLength(json, "utf8");
  if (bytes > maxBytes) return { truncated: true, bytes };

  return JSON.parse(json);
};
