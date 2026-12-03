import "server-only";
import { NonRetriableError } from "inngest";
import type { CredentialType } from "@/generated/prisma/enums";
import prisma from "@/lib/database";
import { decrypt } from "@/lib/encryption";

export const getCredentialValue = async ({
  credentialId,
  userId,
  type,
}: {
  credentialId: string;
  userId: string;
  type: CredentialType;
}) => {
  const credential = await prisma.credential.findUnique({
    where: { id: credentialId, userId, type },
    select: { value: true },
  });

  if (!credential) throw new NonRetriableError("Credential not found");

  return decrypt(credential.value);
};
