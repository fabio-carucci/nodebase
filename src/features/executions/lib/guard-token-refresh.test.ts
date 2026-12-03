import { describe, expect, it, vi } from "vitest";
import { guardTokenRefresh } from "./guard-token-refresh";

const token = { channel: "user:u1:openai-execution", topics: ["status"] };

describe("guardTokenRefresh", () => {
  it("passes a token through", async () => {
    const onSignedOut = vi.fn();
    const refresh = guardTokenRefresh(async () => token, onSignedOut);

    await expect(refresh()).resolves.toBe(token);
    expect(onSignedOut).not.toHaveBeenCalled();
  });

  it("reports a signed-out user instead of returning a token", async () => {
    const onSignedOut = vi.fn();
    const refresh = guardTokenRefresh(async () => null, onSignedOut);

    await expect(refresh()).rejects.toThrow(/signed out/i);
    expect(onSignedOut).toHaveBeenCalledOnce();
  });
});
