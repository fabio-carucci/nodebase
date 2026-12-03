import { randomBytes } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { decrypt, encrypt } from "./encryption";

vi.mock("server-only", () => ({}));

describe("encryption", () => {
  beforeEach(() => {
    process.env.ENCRYPTION_KEY = randomBytes(32).toString("base64");
  });

  it("round trip", () => {
    expect(decrypt(encrypt("sk-test-123"))).toBe("sk-test-123");
  });

  it("format", () => {
    expect(encrypt("x")).toMatch(/^v1:[^:]+:[^:]+:[^:]+$/);
  });

  it("random iv", () => {
    expect(encrypt("x")).not.toBe(encrypt("x"));
  });

  it("tampered", () => {
    const [version, iv, tag, data] = encrypt("sk-test-123").split(":");
    const flipped = Buffer.from(data, "base64");
    flipped[0] ^= 1;
    const tampered = [version, iv, tag, flipped.toString("base64")].join(":");
    expect(() => decrypt(tampered)).toThrow();
  });

  it("truncated tag", () => {
    const [version, iv, tag, data] = encrypt("sk-test-123").split(":");
    const shortTag = Buffer.from(tag, "base64")
      .subarray(0, 4)
      .toString("base64");
    expect(() => decrypt([version, iv, shortTag, data].join(":"))).toThrow();
  });

  it("missing key", () => {
    delete process.env.ENCRYPTION_KEY;
    expect(() => encrypt("x")).toThrow(/ENCRYPTION_KEY/);
  });

  it("wrong length key", () => {
    process.env.ENCRYPTION_KEY = randomBytes(16).toString("base64");
    expect(() => encrypt("x")).toThrow(/ENCRYPTION_KEY/);
  });
});
