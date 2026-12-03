import { createTRPCRouter, protectedProcedure } from "@/trpc/init";
import { PLAN_LIMITS } from "../limits";
import { getPlan } from "./get-plan";
import { getUsage } from "./usage";

export const plansRouter = createTRPCRouter({
  get: protectedProcedure.query(async ({ ctx }) => {
    const user = ctx.auth.user as { id: string; isAnonymous?: boolean | null };
    const [plan, usage] = await Promise.all([getPlan(user), getUsage(user.id)]);

    return {
      plan,
      isGuest: !!user.isAnonymous,
      limits: PLAN_LIMITS[plan],
      proLimits: PLAN_LIMITS.PRO,
      usage,
    };
  }),
});
