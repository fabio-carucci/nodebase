import { randomBytes } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { encrypt } from "@/lib/encryption";
import { getCredentialValue } from "./get-credential-value";

vi.mock("server-only", () => ({}));

const findUnique = vi.fn();
vi.mock("@/lib/database", () => ({
  default: { credential: { findUnique: (args: unknown) => findUnique(args) } },
}));

describe("getCredentialValue", () => {
  beforeEach(() => {
    process.env.ENCRYPTION_KEY = randomBytes(32).toString("base64");
    findUnique.mockReset();
  });

  it("returns the decrypted value for the owner", async () => {
    findUnique.mockResolvedValue({ value: encrypt("sk-1") });

    await expect(
      getCredentialValue({ credentialId: "c1", userId: "u1" }),
    ).resolves.toBe("sk-1");
  });

  it("rejects a credential of another user", async () => {
    findUnique.mockResolvedValue(null);

    await expect(
      getCredentialValue({ credentialId: "c1", userId: "u1" }),
    ).rejects.toThrow("Credential not found");
    expect(findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "c1", userId: "u1" } }),
    );
  });
});
