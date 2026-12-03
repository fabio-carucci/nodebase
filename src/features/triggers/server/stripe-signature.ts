import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Checks a `Stripe-Signature` header (`t=<seconds>,v1=<hex>[,v1=…]`) the way
 * Stripe documents it: HMAC-SHA256 of `<t>.<raw body>` with the endpoint's
 * signing secret. The body must be the bytes as received; re-serialised JSON
 * does not match.
 */
export const verifyStripeSignature = ({
  payload,
  header,
  secret,
  now = Math.floor(Date.now() / 1000),
  toleranceSeconds = 300,
}: {
  payload: string;
  header: string | null;
  secret: string;
  now?: number;
  toleranceSeconds?: number;
}): boolean => {
  if (!header) return false;

  const parts = header.split(",").map((part) => part.split("="));
  const timestamp = Number(parts.find(([key]) => key === "t")?.[1]);
  const signatures = parts
    .filter(([key, value]) => key === "v1" && value)
    .map(([, value]) => Buffer.from(value, "hex"));
  if (!Number.isInteger(timestamp) || signatures.length === 0) return false;
  if (Math.abs(now - timestamp) > toleranceSeconds) return false;

  const expected = createHmac("sha256", secret)
    .update(`${timestamp}.${payload}`)
    .digest();
  return signatures.some(
    (signature) =>
      signature.length === expected.length &&
      timingSafeEqual(signature, expected),
  );
};
