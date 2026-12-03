import "server-only";
import prisma from "@/lib/database";

const FRESH_ACCOUNT_MS = 5 * 60 * 1000;

/**
 * Only an account created by this sign-up receives guest data. Merging into an
 * existing account on sign-in would let anyone who plants a guest session in a
 * victim's browser push workflows and credentials into the victim's account.
 */
export const isFreshAccount = (createdAt: Date, now = new Date()) => {
  const age = now.getTime() - new Date(createdAt).getTime();
  return Number.isFinite(age) && age >= 0 && age < FRESH_ACCOUNT_MS;
};

/**
 * Hands a guest's workflows, credentials and executions
 * to the account just created from the guest session, replacing the samples
 * that account received at sign-up with the guest's own.
 */
export const moveGuestData = async ({
  from,
  to,
  guestCreatedAt,
}: {
  from: string;
  to: string;
  guestCreatedAt: Date;
}) => {
  await prisma.$transaction(async (tx) => {
    // Checked here too, so no caller can merge into an account in use.
    const [ownWorkflows, ownCredentials] = await Promise.all([
      tx.workflow.count({ where: { userId: to, isSample: false } }),
      tx.credential.count({ where: { userId: to } }),
    ]);
    if (ownWorkflows > 0 || ownCredentials > 0) return;

    await tx.workflow.deleteMany({
      where: { userId: to, isSample: true, createdAt: { gte: guestCreatedAt } },
    });
    await tx.workflow.updateMany({
      where: { userId: from },
      data: { userId: to },
    });
    await tx.credential.updateMany({
      where: { userId: from },
      data: { userId: to },
    });
    await tx.execution.updateMany({
      where: { userId: from },
      data: { userId: to },
    });
  });
};
