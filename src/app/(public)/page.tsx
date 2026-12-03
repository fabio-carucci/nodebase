import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Features } from "@/features/landing/components/features";
import { Hero } from "@/features/landing/components/hero";
import { HowItWorks } from "@/features/landing/components/how-it-works";
import { LabSection } from "@/features/landing/components/lab-section";
import { auth } from "@/lib/auth";

const LandingPage = async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (session) redirect("/workflows");

  return (
    <>
      <Hero />
      <HowItWorks />
      <Features />
      <LabSection />
    </>
  );
};

export default LandingPage;
