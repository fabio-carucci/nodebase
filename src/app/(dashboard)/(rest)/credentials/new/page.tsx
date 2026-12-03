import { PageContainer } from "@/components/entity-components";
import { CredentialForm } from "@/features/credentials/components/credential";
import { requireAuth } from "@/lib/auth-utils";

const Page = async () => {
  await requireAuth();

  return (
    <PageContainer>
      <CredentialForm />
    </PageContainer>
  );
};

export default Page;
