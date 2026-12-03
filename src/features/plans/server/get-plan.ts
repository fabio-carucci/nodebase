import "server-only";
import { getStateExternalCustomers } from "@polar-sh/sdk/2026-10/services/customers";
import { polarClient } from "@/lib/polar";
import type { Plan } from "../limits";

export type PlanUser = { id: string; isAnonymous?: boolean | null };

const TTL_MS = 60_000;
const STALE_GRACE_MS = 10 * 60_000;

// Every limit check asks for the plan: without a cache a burst of requests
// hits Polar's rate limit, and a failed lookup would demote a Pro user to Free.
// On errors the last plan is kept for a short grace only, so a cancelled
// subscription cannot stay Pro while Polar is unreachable.
const cache = new Map<string, { plan: Plan; at: number }>();

export const clearPlanCache = () => cache.clear();

export const getPlan = async (
  user: PlanUser,
  now = Date.now(),
): Promise<Plan> => {
  // Guests have no Polar customer and cannot buy Pro.
  if (user.isAnonymous) return "FREE";

  const cached = cache.get(user.id);
  if (cached && now - cached.at < TTL_MS) return cached.plan;

  try {
    const customer = await getStateExternalCustomers(polarClient)(user.id);
    const plan: Plan = customer.active_subscriptions?.length ? "PRO" : "FREE";
    cache.set(user.id, { plan, at: now });
    return plan;
  } catch {
    return cached && now - cached.at < STALE_GRACE_MS ? cached.plan : "FREE";
  }
};
