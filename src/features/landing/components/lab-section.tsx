import { LandingContainer } from "./landing-container";
import { PORTFOLIO_URL, REPOSITORY_URL } from "./links";

const STACK = [
  "Next.js 16",
  "React 19",
  "tRPC",
  "Prisma on Neon",
  "Better Auth",
  "Inngest",
  "AI SDK",
  "React Flow",
  "Polar",
];

export const LabSection = () => (
  <LandingContainer className="mt-24 md:mt-32">
    <section className="rounded-2xl bg-primary px-6 py-12 text-primary-foreground md:px-12 md:py-16">
      <h2 className="text-3xl font-semibold md:text-4xl">
        A Lab project by Fabio Carucci
      </h2>
      <p className="mt-6 max-w-2xl text-lg">
        Nodebase started as Code With Antonio's workflow automation course. I
        finished it and rebuilt the parts a real product needs: plans and daily
        limits, guest access, encrypted credentials, a history of every run and
        an identity of its own.
      </p>
      <ul className="mt-8 flex max-w-2xl flex-wrap gap-2">
        {STACK.map((item) => (
          <li
            key={item}
            className="rounded-md border border-primary-foreground/40 px-2.5 py-1 text-sm"
          >
            {item}
          </li>
        ))}
      </ul>
      <div className="mt-10 flex flex-wrap gap-6">
        <a
          href={PORTFOLIO_URL}
          className="font-semibold underline underline-offset-4"
        >
          See more work on fabio-carucci.com
        </a>
        <a
          href={REPOSITORY_URL}
          className="font-semibold underline underline-offset-4"
        >
          Read the code on GitHub
        </a>
      </div>
    </section>
  </LandingContainer>
);
