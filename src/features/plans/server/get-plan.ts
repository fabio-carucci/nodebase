import "server-only";
import { getStateExternalCustomers } from "@polar-sh/sdk/2026-10/services/customers";
import { polarClient } from "@/lib/polar";
import type { Plan } from "../limits";

export type PlanUser = { id: string; isAnonymous?: boolean | null };

export const getPlan = async (user: PlanUser): Promise<Plan> => {
  // Guests have no Polar customer and cannot buy Pro.
  if (user.isAnonymous) return "FREE";

  try {
    const customer = await getStateExternalCustomers(polarClient)(user.id);
    return customer.active_subscriptions?.length ? "PRO" : "FREE";
  } catch {
    return "FREE";
  }
};
