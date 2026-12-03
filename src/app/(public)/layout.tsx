import { LandingFooter } from "@/features/landing/components/landing-footer";
import { LandingHeader } from "@/features/landing/components/landing-header";

const PublicLayout = ({ children }: { children: React.ReactNode }) => (
  <div className="flex min-h-svh flex-col">
    <LandingHeader />
    <main className="flex-1">{children}</main>
    <LandingFooter />
  </div>
);

export default PublicLayout;
