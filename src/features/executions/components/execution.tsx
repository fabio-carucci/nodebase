"use client";

import { format } from "date-fns";
import { ChevronDownIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { NodeType } from "@/generated/prisma/enums";
import { useSuspenseExecution } from "../hooks/use-executions";
import { ExecutionStatusIcon, formatExecutionDuration } from "./executions";

const statusLabels = {
  RUNNING: "Running",
  SUCCESS: "Succeeded",
  FAILED: "Failed",
} as const;

const nodeLabels: Record<NodeType, string> = {
  INITIAL: "Start",
  MANUAL_TRIGGER: "Manual trigger",
  GOOGLE_FORM_TRIGGER: "Google Form trigger",
  STRIPE_TRIGGER: "Stripe trigger",
  HTTP_REQUEST: "HTTP Request",
  OPENAI: "OpenAI",
  ANTHROPIC: "Anthropic",
  GEMINI: "Gemini",
};

const JsonBlock = ({ label, value }: { label: string; value: unknown }) => {
  if (value === null || value === undefined) return null;

  return (
    <Collapsible className="w-full">
      <CollapsibleTrigger asChild>
        <Button variant="outline" size="sm">
          {label}
          <ChevronDownIcon className="size-4" />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ScrollArea className="mt-2 max-h-72 rounded-md bg-muted">
          <pre className="p-4 text-xs">{JSON.stringify(value, null, 2)}</pre>
        </ScrollArea>
      </CollapsibleContent>
    </Collapsible>
  );
};

const Detail = ({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) => (
  <div className="space-y-1">
    <p className="text-xs text-muted-foreground">{label}</p>
    <div className="text-sm">{children}</div>
  </div>
);

export const ExecutionView = ({ executionId }: { executionId: string }) => {
  const { data: execution } = useSuspenseExecution(executionId);

  return (
    <Card className="shadow-none">
      <CardHeader>
        <div className="flex items-center gap-3">
          <ExecutionStatusIcon status={execution.status} />
          <div>
            <CardTitle>{statusLabels[execution.status]}</CardTitle>
            <CardDescription>Execution {execution.id}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <Detail label="Workflow">
            {execution.workflow ? (
              <Link
                href={`/workflows/${execution.workflow.id}`}
                className="text-blue-500 underline"
                prefetch
              >
                {execution.workflow.name}
              </Link>
            ) : (
              "Deleted workflow"
            )}
          </Detail>
          <Detail label="Started">{format(execution.startedAt, "PPpp")}</Detail>
          <Detail label="Completed">
            {execution.completedAt
              ? format(execution.completedAt, "PPpp")
              : "—"}
          </Detail>
          <Detail label="Duration">
            {execution.completedAt
              ? formatExecutionDuration(
                  execution.startedAt,
                  execution.completedAt,
                )
              : "—"}
          </Detail>
        </div>

        {execution.error && (
          <div className="space-y-2 rounded-md bg-red-50 p-4 dark:bg-red-950/40">
            <p className="text-sm font-medium text-red-900 dark:text-red-200">
              {execution.error}
            </p>
            {execution.errorStack && (
              <Collapsible>
                <CollapsibleTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-900 dark:text-red-200"
                  >
                    Stack trace
                    <ChevronDownIcon className="size-4" />
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <pre className="mt-2 overflow-auto rounded bg-red-100 p-2 text-xs text-red-900 dark:bg-red-950 dark:text-red-200">
                    {execution.errorStack}
                  </pre>
                </CollapsibleContent>
              </Collapsible>
            )}
          </div>
        )}

        {execution.nodes.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">Nodes</p>
            <ol className="space-y-2">
              {execution.nodes.map((node) => (
                <li key={node.id} className="rounded-md border p-3 space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <ExecutionStatusIcon
                      status={node.status}
                      className="size-4"
                    />
                    <span className="font-medium">
                      {nodeLabels[node.nodeType]}
                    </span>
                    {node.completedAt && (
                      <span className="text-xs text-muted-foreground">
                        {formatExecutionDuration(
                          node.startedAt,
                          node.completedAt,
                        )}
                      </span>
                    )}
                  </div>
                  {node.error && (
                    <p className="text-sm text-red-700 dark:text-red-300">
                      {node.error}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <JsonBlock label="Input" value={node.input} />
                    <JsonBlock label="Output" value={node.output} />
                  </div>
                </li>
              ))}
            </ol>
          </div>
        )}

        <JsonBlock label="Final context" value={execution.output} />
      </CardContent>
    </Card>
  );
};
