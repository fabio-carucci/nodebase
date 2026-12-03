import {
  ActivityIcon,
  HistoryIcon,
  KeyRoundIcon,
  StarIcon,
} from "lucide-react";
import { PLAN_LIMITS } from "@/features/plans/limits";
import { LandingContainer } from "./landing-container";

const { FREE, PRO } = PLAN_LIMITS;

const FEATURES = [
  {
    icon: ActivityIcon,
    title: "Live node status",
    text: "Status streams to the editor while the workflow runs, so you see each step as it happens instead of after a refresh.",
  },
  {
    icon: KeyRoundIcon,
    title: "Your own AI keys, encrypted",
    text: "Keys are encrypted at rest, never sent back to the browser, and read only by the node that uses them.",
  },
  {
    icon: HistoryIcon,
    title: "Run history, node by node",
    text: "Open any run to see the input and output of every node, with secrets masked.",
  },
  {
    icon: StarIcon,
    title: "Free and Pro plans",
    text: `Free gives you ${FREE.workflows} workflows and ${FREE.executionsPerDay} runs a day. Pro raises that to ${PRO.workflows} and ${PRO.executionsPerDay} and adds webhook triggers. Checkout runs in a sandbox with a test card, so nothing is charged.`,
  },
];

export const Features = () => (
  <LandingContainer className="mt-24 md:mt-32">
    <h2 className="text-3xl font-semibold md:text-4xl">What you get</h2>
    <div className="mt-12 grid gap-x-12 gap-y-10 md:grid-cols-2">
      {FEATURES.map((feature) => (
        <div key={feature.title} className="flex gap-4 border-t pt-6">
          <feature.icon className="mt-1 size-5 shrink-0 text-primary" />
          <div className="flex flex-col gap-2">
            <h3 className="text-lg font-semibold">{feature.title}</h3>
            <p className="text-muted-foreground">{feature.text}</p>
          </div>
        </div>
      ))}
    </div>
  </LandingContainer>
);
