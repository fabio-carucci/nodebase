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
import { useSuspenseExecution } from "../hooks/use-executions";
import { ExecutionStatusIcon, formatExecutionDuration } from "./executions";

const statusLabels = {
  RUNNING: "Running",
  SUCCESS: "Succeeded",
  FAILED: "Failed",
} as const;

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
            <Link
              href={`/workflows/${execution.workflow.id}`}
              className="text-blue-500 underline"
              prefetch
            >
              {execution.workflow.name}
            </Link>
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

        {execution.output !== null && (
          <Detail label="Output">
            <ScrollArea className="max-h-96 rounded-md bg-muted">
              <pre className="p-4 text-xs">
                {JSON.stringify(execution.output, null, 2)}
              </pre>
            </ScrollArea>
          </Detail>
        )}
      </CardContent>
    </Card>
  );
};
