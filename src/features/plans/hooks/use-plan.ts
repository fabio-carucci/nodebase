import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";

export const usePlan = () => {
  const trpc = useTRPC();
  return useQuery(trpc.plans.get.queryOptions());
};

/** Refreshes plan usage after something that changes the counts (create, delete, run). */
export const useRefreshPlan = () => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries(trpc.plans.get.queryOptions());
};
