import { HistoryIcon, MousePointerClickIcon, WorkflowIcon } from "lucide-react";
import { LandingContainer } from "./landing-container";

const STEPS = [
  {
    icon: MousePointerClickIcon,
    title: "Pick a trigger",
    text: "Start a workflow by hand, from a Google Form submission or from a Stripe event.",
  },
  {
    icon: WorkflowIcon,
    title: "Chain the nodes",
    text: "Call any HTTP API, then hand the result to OpenAI, Anthropic or Gemini with your own key. Each node's output feeds the next one through variables.",
  },
  {
    icon: HistoryIcon,
    title: "Watch it run",
    text: "Each node turns green or red the moment it finishes. Every run is saved with what each node received and returned.",
  },
];

export const HowItWorks = () => (
  <LandingContainer className="mt-24 md:mt-32">
    <h2 className="text-3xl font-semibold md:text-4xl">How it works</h2>
    <div className="relative mt-12">
      {/* The line joins the step markers the way edges join nodes in the editor. */}
      <div
        aria-hidden
        className="absolute top-7 right-[calc((100%-4rem)/3)] left-7 hidden h-0.5 bg-primary/30 md:block"
      />
      <ol className="grid gap-10 md:grid-cols-3 md:gap-8">
        {STEPS.map((step, i) => (
          <li key={step.title} className="relative flex flex-col gap-4">
            <div className="flex size-14 items-center justify-center rounded-xl border-2 border-primary bg-card text-primary">
              <step.icon className="size-6" />
            </div>
            <h3 className="text-xl font-semibold">
              {i + 1}. {step.title}
            </h3>
            <p className="max-w-sm text-muted-foreground">{step.text}</p>
          </li>
        ))}
      </ol>
    </div>
  </LandingContainer>
);
