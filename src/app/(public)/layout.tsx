import { headers } from "next/headers";
import { LandingFooter } from "@/features/landing/components/landing-footer";
import { LandingHeader } from "@/features/landing/components/landing-header";
import { auth } from "@/lib/auth";

const PublicLayout = async ({ children }: { children: React.ReactNode }) => {
  const session = await auth.api.getSession({ headers: await headers() });

  return (
    <div className="flex min-h-svh flex-col">
      <LandingHeader signedIn={!!session} />
      <main className="flex-1">{children}</main>
      <LandingFooter />
    </div>
  );
};

export default PublicLayout;
