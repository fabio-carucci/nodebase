import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { GuestButton } from "./guest-button";
import { LandingContainer } from "./landing-container";

/** With a session it links back to the app instead of offering a guest one. */
export const LandingHeader = ({ signedIn }: { signedIn: boolean }) => (
  <LandingContainer className="pt-4 md:pt-6">
    <header className="flex items-center justify-between gap-4 rounded-xl bg-sidebar px-4 py-3 text-sidebar-foreground shadow-lg md:px-6">
      <Link href="/" className="flex items-center gap-3 font-heading text-lg">
        <Image src="/logo.svg" alt="" width={32} height={32} />
        Nodebase
      </Link>
      <nav className="flex items-center gap-4 text-sm md:gap-6">
        {signedIn ? (
          <Button
            size="sm"
            asChild
            className="bg-brand-cta text-brand-cta-foreground hover:bg-brand-cta/85"
          >
            <Link href="/workflows">Open the app</Link>
          </Button>
        ) : (
          <>
            <Link href="/login" className="hover:underline underline-offset-4">
              Log in
            </Link>
            <GuestButton size="sm" />
          </>
        )}
      </nav>
    </header>
  </LandingContainer>
);
