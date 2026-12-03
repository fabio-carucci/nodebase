import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyStripeSignature } from "./stripe-signature";

const secret = "whsec_test";
const now = 1_800_000_000;
const sign = (payload: string, key = secret, t = now) =>
  `t=${t},v1=${createHmac("sha256", key).update(`${t}.${payload}`).digest("hex")}`;
const payload = JSON.stringify({ id: "evt_1", type: "charge.succeeded" });
const verify = (header: string | null, body = payload) =>
  verifyStripeSignature({ payload: body, header, secret, now });

describe("verifyStripeSignature", () => {
  it("accepts a valid signature", () => {
    expect(verify(sign(payload))).toBe(true);
  });

  it("refuses a signature made with another secret", () => {
    expect(verify(sign(payload, "whsec_other"))).toBe(false);
  });

  it("refuses a body changed by one character", () => {
    expect(verify(sign(payload), payload.replace("evt_1", "evt_2"))).toBe(
      false,
    );
  });

  it("refuses a signature older than five minutes", () => {
    expect(verify(sign(payload, secret, now - 301))).toBe(false);
  });

  it("accepts a header listing several signatures when one matches", () => {
    const header = `${sign(payload)},v1=${"0".repeat(64)}`;
    expect(verify(header)).toBe(true);
  });

  it.each([null, "", "v1=abc", "t=notanumber,v1=abc"])(
    "refuses a malformed header (%s)",
    (header) => {
      expect(verify(header)).toBe(false);
    },
  );

  it("verifies the raw body exactly as it arrived", () => {
    const raw = '{\n  "id": "evt_1",\n  "note": "café ☕"\n}';
    expect(verify(sign(raw), raw)).toBe(true);
    expect(verify(sign(raw), JSON.stringify(JSON.parse(raw)))).toBe(false);
  });
});
