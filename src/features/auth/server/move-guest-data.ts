import "server-only";
import prisma from "@/lib/database";

/**
 * Hands a guest's workflows and credentials (executions follow their workflow)
 * to the account the guest signed up or signed in with, without doubling the
 * sample workflows.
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
    // Samples newer than the guest belong to an account created by this sign-up.
    await tx.workflow.deleteMany({
      where: { userId: to, isSample: true, createdAt: { gte: guestCreatedAt } },
    });

    const targetHasSamples =
      (await tx.workflow.count({ where: { userId: to, isSample: true } })) > 0;
    if (targetHasSamples) {
      await tx.workflow.deleteMany({
        where: { userId: from, isSample: true, executions: { none: {} } },
      });
    }

    await tx.workflow.updateMany({
      where: { userId: from },
      data: { userId: to },
    });
    await tx.credential.updateMany({
      where: { userId: from },
      data: { userId: to },
    });
  });
};
