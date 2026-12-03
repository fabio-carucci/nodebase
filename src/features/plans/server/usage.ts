import "server-only";
import { TRPCError } from "@trpc/server";
import type { Prisma } from "@/generated/prisma/client";
import { ExecutionTrigger } from "@/generated/prisma/enums";
import prisma from "@/lib/database";
import {
  GLOBAL_EXECUTIONS_PER_DAY,
  GUEST_EXECUTIONS_PER_DAY,
  PLAN_LIMITS,
  type Plan,
} from "../limits";
import { getPlan, type PlanUser } from "./get-plan";

export const startOfUtcDay = (now = new Date()) =>
  new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

const forbid = (message: string): never => {
  throw new TRPCError({ code: "FORBIDDEN", message });
};

type Db = Pick<Prisma.TransactionClient, "execution">;

const todayRuns = (where: Record<string, unknown> = {}, db: Db = prisma) =>
  db.execution.count({
    where: { ...where, startedAt: { gte: startOfUtcDay() } },
  });

export const getUsage = async (userId: string) => {
  const [workflows, credentials, executionsToday] = await Promise.all([
    prisma.workflow.count({ where: { userId, isSample: false } }),
    prisma.credential.count({ where: { userId } }),
    todayRuns({ userId }),
  ]);

  return { workflows, credentials, executionsToday };
};

type CountDb = Pick<Prisma.TransactionClient, "workflow" | "credential">;

export const assertCanCreateWorkflow = async (
  user: PlanUser,
  db: CountDb = prisma,
  plan?: Plan,
) => {
  const limit = PLAN_LIMITS[plan ?? (await getPlan(user))].workflows;
  const count = await db.workflow.count({
    where: { userId: user.id, isSample: false },
  });

  if (count >= limit) {
    forbid(
      limit === PLAN_LIMITS.FREE.workflows
        ? `Free plan: up to ${limit} workflows. Upgrade to Pro for more.`
        : `Pro plan: up to ${limit} workflows.`,
    );
  }
};

export const assertCanCreateCredential = async (
  user: PlanUser,
  db: CountDb = prisma,
  plan?: Plan,
) => {
  const limit = PLAN_LIMITS[plan ?? (await getPlan(user))].credentials;
  if (limit === null) return;

  const count = await db.credential.count({ where: { userId: user.id } });
  if (count >= limit) {
    forbid(`Free plan: up to ${limit} credentials. Upgrade to Pro for more.`);
  }
};

export const assertCanExecute = async (
  user: PlanUser,
  { via, workflowId }: { via: "manual" | "webhook"; workflowId: string },
  db: Db = prisma,
  plan?: Plan,
) => {
  if (process.env.EXECUTIONS_DISABLED === "true") {
    forbid("Runs are paused right now.");
  }
  if ((await todayRuns({}, db)) >= GLOBAL_EXECUTIONS_PER_DAY) {
    forbid("Runs are paused right now.");
  }

  if (
    user.isAnonymous &&
    (await todayRuns({ user: { isAnonymous: true } }, db)) >=
      GUEST_EXECUTIONS_PER_DAY
  ) {
    forbid("Guest runs are paused for today. Create an account to keep going.");
  }

  const limits = PLAN_LIMITS[plan ?? (await getPlan(user))];

  if (via === "webhook" && !limits.webhooks) {
    forbid("Webhook triggers are a Pro feature.");
  }

  if ((await todayRuns({ userId: user.id }, db)) >= limits.executionsPerDay) {
    forbid(
      `Daily run limit reached (${limits.executionsPerDay}). It resets at midnight UTC.`,
    );
  }

  if (
    via === "webhook" &&
    (await todayRuns({ workflowId, trigger: ExecutionTrigger.WEBHOOK }, db)) >=
      limits.webhookRunsPerWorkflowPerDay
  ) {
    forbid("This workflow reached its webhook limit for today.");
  }
};
