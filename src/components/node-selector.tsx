"use client";

import { createId } from "@paralleldrive/cuid2";
import { useReactFlow } from "@xyflow/react";
import { GlobeIcon, MousePointerIcon } from "lucide-react";
import Image from "next/image";
import { useCallback } from "react";
import { toast } from "sonner";
import { usePlan } from "@/features/plans/hooks/use-plan";
import { NodeType } from "@/generated/prisma/enums";
import { useUpgradeModal } from "@/hooks/use-upgrade-modal";
import { Badge } from "./ui/badge";
import { Separator } from "./ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "./ui/sheet";

export type NodeTypeOption = {
  type: NodeType;
  label: string;
  description: string;
  icon: React.ComponentType<{ className: string }> | string;
};

const WEBHOOK_TRIGGERS = new Set<NodeType>([
  NodeType.GOOGLE_FORM_TRIGGER,
  NodeType.STRIPE_TRIGGER,
]);

const triggerNodes: NodeTypeOption[] = [
  {
    type: NodeType.MANUAL_TRIGGER,
    label: "Trigger manually",
    description:
      "Runs the flow on clicking a button. Good for getting started quickly.",
    icon: MousePointerIcon,
  },
  {
    type: NodeType.GOOGLE_FORM_TRIGGER,
    label: "Google Form",
    description: "Runs the flow when a Google Form is submitted.",
    icon: "/logos/googleform.svg",
  },
  {
    type: NodeType.STRIPE_TRIGGER,
    label: "Stripe",
    description: "Runs the flow when a Stripe event is captured.",
    icon: "/logos/stripe.svg",
  },
];

const executionNodes: NodeTypeOption[] = [
  {
    type: NodeType.HTTP_REQUEST,
    label: "HTTP Request",
    description: "Makes an HTTP request.",
    icon: GlobeIcon,
  },
  {
    type: NodeType.GEMINI,
    label: "Gemini",
    description: "Makes a request to Gemini.",
    icon: "/logos/gemini.svg",
  },
  {
    type: NodeType.OPENAI,
    label: "OpenAI",
    description: "Makes a request to OpenAI.",
    icon: "/logos/openai.svg",
  },
  {
    type: NodeType.ANTHROPIC,
    label: "Anthropic",
    description: "Makes a request to Anthropic.",
    icon: "/logos/anthropic.svg",
  },
];

interface NodeSelectorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}

export function NodeSelector({
  open,
  onOpenChange,
  children,
}: NodeSelectorProps) {
  const { setNodes, getNodes, screenToFlowPosition } = useReactFlow();
  const { data: plan } = usePlan();
  const { openModal, modal } = useUpgradeModal();
  const webhooksLocked = plan ? !plan.limits.webhooks : false;

  const handleNodeSelect = useCallback(
    (selection: NodeTypeOption) => {
      if (webhooksLocked && WEBHOOK_TRIGGERS.has(selection.type)) {
        openModal("Webhook triggers are a Pro feature.");
        return;
      }

      // Check if trying to add a manual trigger when one already exists
      if (selection.type === NodeType.MANUAL_TRIGGER) {
        const nodes = getNodes();
        const hasManualTrigger = nodes.some(
          (node) => node.type === NodeType.MANUAL_TRIGGER,
        );
        if (hasManualTrigger) {
          toast.error("A manual trigger already exists");
          return;
        }
      }

      setNodes((nodes) => {
        const hasInitialTrigger = nodes.some(
          (node) => node.type === NodeType.INITIAL,
        );

        const centerX = window.innerWidth / 2;
        const centerY = window.innerHeight / 2;

        const flowPosition = screenToFlowPosition({
          x: centerX + (Math.random() - 0.5) * 200,
          y: centerY + (Math.random() - 0.5) * 200,
        });

        const newNode = {
          id: createId(),
          data: {},
          position: flowPosition,
          type: selection.type,
        };

        if (hasInitialTrigger) {
          return [newNode];
        }

        return [...nodes, newNode];
      });

      onOpenChange(false);
    },
    [
      getNodes,
      setNodes,
      screenToFlowPosition,
      onOpenChange,
      webhooksLocked,
      openModal,
    ],
  );

  return (
    <>
      {modal}
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetTrigger asChild>{children}</SheetTrigger>
        <SheetContent side="right" className="w-full sm:max-w-md overflow-auto">
          <SheetHeader>
            <SheetTitle>What triggers this workflow?</SheetTitle>
            <SheetDescription>
              A trigger is a step that starts your workflow.
            </SheetDescription>
          </SheetHeader>
          <div>
            {triggerNodes.map((nodeType) => {
              const Icon = nodeType.icon;
              return (
                <button
                  type="button"
                  key={nodeType.type}
                  className="w-full justify-start h-auto py-5 px-4 rounded-none cursor-pointer border-l-2 border-transparent hover:border-l-primary"
                  onClick={() => handleNodeSelect(nodeType)}
                >
                  <div className="flex items-center gap-6 w-full overflow-hidden">
                    {typeof Icon === "string" ? (
                      <Image
                        src={Icon}
                        alt={nodeType.label}
                        width={20}
                        height={20}
                        unoptimized
                        className="size-5 object-contain rounded-sm"
                      />
                    ) : (
                      <Icon className="size-5" />
                    )}
                    <div className="flex flex-col items-start text-left">
                      <span className="font-medium text-sm flex items-center gap-2">
                        {nodeType.label}
                        {webhooksLocked &&
                          WEBHOOK_TRIGGERS.has(nodeType.type) && (
                            <Badge variant="secondary">Pro</Badge>
                          )}
                      </span>
                      <span className="text-muted-foreground text-xs">
                        {nodeType.description}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <Separator />

          <div>
            {executionNodes.map((nodeType) => {
              const Icon = nodeType.icon;
              return (
                <button
                  type="button"
                  key={nodeType.type}
                  className="w-full justify-start h-auto py-5 px-4 rounded-none cursor-pointer border-l-2 border-transparent hover:border-l-primary"
                  onClick={() => handleNodeSelect(nodeType)}
                >
                  <div className="flex items-center gap-6 w-full overflow-hidden">
                    {typeof Icon === "string" ? (
                      <Image
                        src={Icon}
                        alt={nodeType.label}
                        width={20}
                        height={20}
                        unoptimized
                        className="size-5 object-contain rounded-sm"
                      />
                    ) : (
                      <Icon className="size-5" />
                    )}
                    <div className="flex flex-col items-start text-left">
                      <span className="font-medium text-sm">
                        {nodeType.label}
                      </span>
                      <span className="text-muted-foreground text-xs">
                        {nodeType.description}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
