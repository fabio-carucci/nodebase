import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearPlanCache, getPlan } from "./get-plan";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/polar", () => ({ polarClient: {} }));

let calls = 0;
let customerState: () => Promise<unknown>;
vi.mock("@polar-sh/sdk/2026-10/services/customers", () => ({
  getStateExternalCustomers: () => () => {
    calls++;
    return customerState();
  },
}));

describe("getPlan", () => {
  beforeEach(() => {
    calls = 0;
    clearPlanCache();
  });

  it("treats guests as Free without asking Polar", async () => {
    await expect(getPlan({ id: "u1", isAnonymous: true })).resolves.toBe(
      "FREE",
    );
    expect(calls).toBe(0);
  });

  it("falls back to Free when Polar fails", async () => {
    customerState = () => Promise.reject(new Error("not found"));
    await expect(getPlan({ id: "u1" })).resolves.toBe("FREE");
  });

  it("is Pro with an active subscription", async () => {
    customerState = async () => ({ active_subscriptions: [{}] });
    await expect(getPlan({ id: "u1" })).resolves.toBe("PRO");
  });

  it("asks Polar once per user within a minute", async () => {
    customerState = async () => ({ active_subscriptions: [{}] });
    await getPlan({ id: "u1" });
    await getPlan({ id: "u1" });
    expect(calls).toBe(1);
  });

  it("keeps the last known plan when Polar fails", async () => {
    customerState = async () => ({ active_subscriptions: [{}] });
    const now = Date.now();
    await getPlan({ id: "u1" }, now);
    customerState = () => Promise.reject(new Error("rate limited"));
    await expect(getPlan({ id: "u1" }, now + 120_000)).resolves.toBe("PRO");
  });

  it("stops trusting a stale plan after ten minutes of Polar errors", async () => {
    customerState = async () => ({ active_subscriptions: [{}] });
    const now = Date.now();
    await getPlan({ id: "u1" }, now);
    customerState = () => Promise.reject(new Error("rate limited"));
    await expect(getPlan({ id: "u1" }, now + 11 * 60_000)).resolves.toBe(
      "FREE",
    );
  });
});
