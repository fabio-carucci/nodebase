import type { Metadata } from "next";
import { LandingContainer } from "@/features/landing/components/landing-container";
import { CONTACT_URL } from "@/features/landing/components/links";

export const metadata: Metadata = { title: "Privacy" };

const Section = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <section className="flex flex-col gap-3 border-t pt-8">
    <h2 className="text-2xl font-semibold">{title}</h2>
    {children}
  </section>
);

const PrivacyPage = () => (
  <LandingContainer className="pt-16 md:pt-24">
    <div className="flex max-w-3xl flex-col gap-10 leading-relaxed">
      <div className="flex flex-col gap-4">
        <h1 className="text-4xl font-semibold md:text-5xl">Privacy</h1>
        <p className="text-lg text-brand-muted">
          Nodebase is a Lab project by Fabio Carucci. This page says what it
          stores, who handles it and how to delete it.
        </p>
        <p className="text-sm text-muted-foreground">
          Last updated on 3 December 2026.
        </p>
      </div>

      <Section title="What Nodebase stores">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            Your account: name, email and a hashed password, or the profile
            GitHub or Google shares when you sign in with them. Guests get a
            generated placeholder instead.
          </li>
          <li>Your workflows and the settings of each node.</li>
          <li>
            Your credentials. API keys are encrypted before they are saved and
            are never sent back to your browser.
          </li>
          <li>
            Your runs: when each one ran, whether it succeeded, and what each
            node received and returned. Values that look like secrets are
            masked, and any value over 32 KB is replaced by a note of its size.
          </li>
          <li>
            A cookie that keeps you signed in, and your theme choice in your
            browser&apos;s storage. There are no analytics or advertising
            cookies.
          </li>
        </ul>
      </Section>

      <Section title="Who handles it">
        <ul className="list-disc space-y-2 pl-5">
          <li>Neon hosts the database and Vercel hosts the app.</li>
          <li>Inngest runs the workflows, so it handles each run's data.</li>
          <li>
            Polar handles the Pro plan in sandbox mode: it receives your name
            and email when you create an account, and no real payment is ever
            taken. Guests are not sent to Polar.
          </li>
          <li>
            Sentry receives error reports, performance traces and server logs
            from the live site, without AI prompts or responses. In the browser
            it can record a replay of the session with all text and inputs
            masked.
          </li>
          <li>
            The AI provider you choose (OpenAI, Anthropic or Google) receives
            the prompts of your AI nodes, sent with your own key under your own
            agreement with them.
          </li>
          <li>GitHub or Google, if you sign in with them.</li>
        </ul>
      </Section>

      <Section title="How long it is kept">
        <p>
          Guest sessions and everything in them are deleted after 7 days without
          activity. Accounts and their data are kept until you delete them.
        </p>
      </Section>

      <Section title="Deleting your account">
        <p>
          In the app, choose Delete account at the bottom of the sidebar and
          type <strong>delete</strong> to confirm. Your account, workflows,
          credentials, runs and sessions are deleted at once, and Nodebase asks
          Polar to delete your customer profile.
        </p>
      </Section>

      <Section title="Contact">
        <p>
          Questions about your data? Write to me through the{" "}
          <a href={CONTACT_URL} className="text-primary underline">
            contact form on fabio-carucci.com
          </a>
          .
        </p>
      </Section>
    </div>
  </LandingContainer>
);

export default PrivacyPage;
