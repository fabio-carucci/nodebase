import { describe, expect, it, vi } from "vitest";
import { lockUser } from "./user-lock";

vi.mock("server-only", () => ({}));

const makeTx = (
  opts: { tryResult?: boolean; waitFails?: boolean; otherError?: boolean } = {},
) => {
  const calls: string[] = [];
  const tx = {
    $queryRaw: vi.fn(() => {
      calls.push("try-lock");
      return Promise.resolve([{ locked: opts.tryResult ?? true }]);
    }),
    $executeRaw: vi.fn((strings: TemplateStringsArray) => {
      if (strings.join("?").includes("lock_timeout")) {
        calls.push("set-timeout");
        return Promise.resolve(0);
      }
      calls.push("lock");
      if (opts.waitFails) {
        return Promise.reject(
          new Error("canceling statement due to lock timeout"),
        );
      }
      if (opts.otherError) return Promise.reject(new Error("connection reset"));
      return Promise.resolve(1);
    }),
  };
  return { tx, calls };
};

describe("lockUser", () => {
  it("try: refuses at once when the lock is taken", async () => {
    const { tx } = makeTx({ tryResult: false });
    await expect(lockUser(tx as never, "u1", "try")).rejects.toMatchObject({
      code: "TOO_MANY_REQUESTS",
    });
  });

  it("wait: bounds the wait, then takes the blocking lock", async () => {
    const { tx, calls } = makeTx();
    await lockUser(tx as never, "u1", "wait");
    expect(calls).toEqual(["set-timeout", "lock"]);
  });

  it("wait: turns a lock timeout into a retry-later error", async () => {
    const { tx } = makeTx({ waitFails: true });
    await expect(lockUser(tx as never, "u1", "wait")).rejects.toMatchObject({
      code: "TOO_MANY_REQUESTS",
    });
  });

  it("wait: passes other database errors through", async () => {
    const { tx } = makeTx({ otherError: true });
    await expect(lockUser(tx as never, "u1", "wait")).rejects.toThrow(
      "connection reset",
    );
  });
});
