import { beforeEach, describe, expect, it, vi } from "vitest";
import { getPlan } from "./get-plan";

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
});
