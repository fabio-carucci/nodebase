import type { Prisma } from "@/generated/prisma/client";

const MAX_BYTES = 32_768;

/** Keeps stored run data bounded: values over the limit become a marker with their size. */
export const capJson = (
  value: unknown,
  maxBytes = MAX_BYTES,
): Prisma.InputJsonValue | null => {
  const json = JSON.stringify(value);
  if (json === undefined) return null;

  const bytes = Buffer.byteLength(json, "utf8");
  if (bytes > maxBytes) return { truncated: true, bytes };

  return JSON.parse(json);
};
