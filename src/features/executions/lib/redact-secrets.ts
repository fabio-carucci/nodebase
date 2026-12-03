const MASK = "[redacted]";

// Matched on the key lower-cased without "-" and "_": "x-api-key", "clientSecret"
// and "authToken" are masked, "tokens" (a count) is not.
const SECRET_KEY_ENDINGS = [
  "authorization",
  "cookie",
  "password",
  "passwd",
  "secret",
  "token",
  "apikey",
  "privatekey",
];

const isSecretKey = (key: string) => {
  const normalized = key.toLowerCase().replace(/[-_]/g, "");
  return SECRET_KEY_ENDINGS.some((ending) => normalized.endsWith(ending));
};

const redactString = (value: string) =>
  value
    .replace(/(https?:\/\/)[^\s/:@]+:[^\s/@]+@/gi, `$1${MASK}@`)
    .replace(
      /([?&](?:key|api_key|apikey|token|access_token|secret|password)=)[^&\s"']+/gi,
      `$1${MASK}`,
    )
    .replace(/\bBearer\s+[\w.~+/-]+=*/gi, `Bearer ${MASK}`)
    .replace(/\b(?:sk|pk|rk)-[\w-]{12,}/g, MASK)
    .replace(/\b(?:(?:sk|pk|rk)_(?:live|test)|whsec)_[A-Za-z0-9]{8,}/g, MASK);

/** Masks credential-shaped values before run data is stored or published. */
export const redactSecrets = (value: unknown): unknown => {
  if (typeof value === "string") return redactString(value);
  if (Array.isArray(value)) return value.map(redactSecrets);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, inner]) => [
        key,
        isSecretKey(key) ? MASK : redactSecrets(inner),
      ]),
    );
  }
  return value;
};
