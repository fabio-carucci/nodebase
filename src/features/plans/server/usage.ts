import "server-only";
import { TRPCError } from "@trpc/server";
import { ExecutionTrigger } from "@/generated/prisma/enums";
import prisma from "@/lib/database";
import { GLOBAL_EXECUTIONS_PER_DAY, PLAN_LIMITS } from "../limits";
import { getPlan, type PlanUser } from "./get-plan";

export const startOfUtcDay = (now = new Date()) =>
  new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

const forbid = (message: string): never => {
  throw new TRPCError({ code: "FORBIDDEN", message });
};

const todayRuns = (where: Record<string, unknown> = {}) =>
  prisma.execution.count({
    where: { ...where, startedAt: { gte: startOfUtcDay() } },
  });

export const getUsage = async (userId: string) => {
  const [workflows, credentials, executionsToday] = await Promise.all([
    prisma.workflow.count({ where: { userId, isSample: false } }),
    prisma.credential.count({ where: { userId } }),
    todayRuns({ workflow: { userId } }),
  ]);

  return { workflows, credentials, executionsToday };
};

export const assertCanCreateWorkflow = async (user: PlanUser) => {
  const limit = PLAN_LIMITS[await getPlan(user)].workflows;
  const count = await prisma.workflow.count({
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

export const assertCanCreateCredential = async (user: PlanUser) => {
  const limit = PLAN_LIMITS[await getPlan(user)].credentials;
  if (limit === null) return;

  const count = await prisma.credential.count({ where: { userId: user.id } });
  if (count >= limit) {
    forbid(`Free plan: up to ${limit} credentials. Upgrade to Pro for more.`);
  }
};

export const assertCanExecute = async (
  user: PlanUser,
  { via, workflowId }: { via: "manual" | "webhook"; workflowId: string },
) => {
  if (process.env.EXECUTIONS_DISABLED === "true") {
    forbid("Runs are paused right now.");
  }
  if ((await todayRuns()) >= GLOBAL_EXECUTIONS_PER_DAY) {
    forbid("Runs are paused right now.");
  }

  const limits = PLAN_LIMITS[await getPlan(user)];

  if (via === "webhook" && !limits.webhooks) {
    forbid("Webhook triggers are a Pro feature.");
  }

  if (
    (await todayRuns({ workflow: { userId: user.id } })) >=
    limits.executionsPerDay
  ) {
    forbid(
      `Daily run limit reached (${limits.executionsPerDay}). It resets at midnight UTC.`,
    );
  }

  if (
    via === "webhook" &&
    (await todayRuns({ workflowId, trigger: ExecutionTrigger.WEBHOOK })) >=
      limits.webhookRunsPerWorkflowPerDay
  ) {
    forbid("This workflow reached its webhook limit for today.");
  }
};
