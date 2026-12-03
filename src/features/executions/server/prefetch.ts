import type { inferInput } from "@trpc/tanstack-react-query";
import { prefetch, trpc } from "@/trpc/server";

type Input = inferInput<typeof trpc.executions.getMany>;

export async function prefetchExecutions(params: Input) {
  return prefetch(trpc.executions.getMany.queryOptions(params));
}

export async function prefetchExecution(id: string) {
  return prefetch(trpc.executions.getOne.queryOptions({ id }));
}
