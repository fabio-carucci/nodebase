import type { Metadata } from "next";
import { PageContainer } from "@/components/entity-components";
import { CredentialForm } from "@/features/credentials/components/credential";
import { requireAuth } from "@/lib/auth-utils";

export const metadata: Metadata = { title: "New credential" };

const Page = async () => {
  await requireAuth();

  return (
    <PageContainer>
      <CredentialForm />
    </PageContainer>
  );
};

export default Page;
