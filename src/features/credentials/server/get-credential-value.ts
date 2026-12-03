import "server-only";
import { NonRetriableError } from "inngest";
import prisma from "@/lib/database";
import { decrypt } from "@/lib/encryption";

export const getCredentialValue = async ({
  credentialId,
  userId,
}: {
  credentialId: string;
  userId: string;
}) => {
  const credential = await prisma.credential.findUnique({
    where: { id: credentialId, userId },
    select: { value: true },
  });

  if (!credential) throw new NonRetriableError("Credential not found");

  return decrypt(credential.value);
};
