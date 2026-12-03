import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import editorLight from "../assets/editor.png";
import editorDark from "../assets/editor-dark.png";
import { GuestButton } from "./guest-button";
import { LandingContainer } from "./landing-container";

const SCREENSHOT_ALT =
  "The Nodebase editor after a run: a manual trigger, an HTTP request and a Gemini node, each marked as successful.";

// Both images stay lazy: the hidden one is never fetched. Preloading either
// would download both, whatever the theme.
export const Hero = () => (
  <LandingContainer className="pt-16 md:pt-24">
    <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
      <h1 className="text-4xl leading-[1.08] font-semibold text-balance md:text-6xl">
        Automate work with triggers, HTTP calls and AI
      </h1>
      <p className="mt-6 max-w-2xl text-lg text-balance text-brand-muted md:text-xl">
        Draw a workflow, run it, and watch each node light up as it works. Try
        it without an account: two example workflows are ready for you.
      </p>
      <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
        <GuestButton size="lg" />
        <Button size="lg" variant="outline" asChild>
          <Link href="/signup">Sign up</Link>
        </Button>
      </div>
    </div>
    <div className="mt-16 overflow-hidden rounded-xl border shadow-2xl md:mt-20">
      <Image
        src={editorLight}
        alt={SCREENSHOT_ALT}
        fetchPriority="high"
        sizes="(min-width: 1280px) 1200px, 100vw"
        className="dark:hidden"
      />
      <Image
        src={editorDark}
        alt={SCREENSHOT_ALT}
        fetchPriority="high"
        sizes="(min-width: 1280px) 1200px, 100vw"
        className="hidden dark:block"
      />
    </div>
  </LandingContainer>
);
