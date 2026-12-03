export type Plan = "FREE" | "PRO";

export const PLAN_LIMITS: Record<
  Plan,
  {
    workflows: number;
    credentials: number | null;
    executionsPerDay: number;
    webhooks: boolean;
    webhookRunsPerWorkflowPerDay: number;
  }
> = {
  FREE: {
    workflows: 3,
    credentials: 2,
    executionsPerDay: 50,
    webhooks: false,
    webhookRunsPerWorkflowPerDay: 0,
  },
  PRO: {
    workflows: 20,
    credentials: null,
    executionsPerDay: 500,
    webhooks: true,
    webhookRunsPerWorkflowPerDay: 100,
  },
};

export const GLOBAL_EXECUTIONS_PER_DAY = 2000;
