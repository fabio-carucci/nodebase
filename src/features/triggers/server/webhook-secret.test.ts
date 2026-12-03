import { describe, expect, it } from "vitest";
import { generateWebhookSecret, secretsMatch } from "./webhook-secret";

describe("webhook secrets", () => {
  it("generates a different 43-character secret each time", () => {
    const a = generateWebhookSecret();
    const b = generateWebhookSecret();
    expect(a).toHaveLength(43);
    expect(b).toHaveLength(43);
    expect(a).not.toBe(b);
  });

  it("matches only the same secret", () => {
    const secret = generateWebhookSecret();
    expect(secretsMatch(secret, secret)).toBe(true);
    expect(secretsMatch(generateWebhookSecret(), secret)).toBe(false);
    expect(secretsMatch("short", secret)).toBe(false);
    expect(secretsMatch(null, secret)).toBe(false);
  });
});
