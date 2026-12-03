import Link from "next/link";
import { LandingContainer } from "./landing-container";
import { PORTFOLIO_URL, REPOSITORY_URL } from "./links";

export const LandingFooter = () => (
  <footer className="mt-24 border-t">
    <LandingContainer className="flex flex-col gap-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
      <p>© {new Date().getFullYear()} Fabio Carucci</p>
      <nav className="flex gap-6">
        <Link href="/privacy" className="hover:text-foreground">
          Privacy
        </Link>
        <a href={PORTFOLIO_URL} className="hover:text-foreground">
          Portfolio
        </a>
        <a href={REPOSITORY_URL} className="hover:text-foreground">
          GitHub
        </a>
      </nav>
    </LandingContainer>
  </footer>
);
