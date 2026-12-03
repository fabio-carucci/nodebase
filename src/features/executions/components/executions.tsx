"use client";

import { formatDistanceToNow } from "date-fns";
import { CheckCircle2Icon, Loader2Icon, XCircleIcon } from "lucide-react";
import {
  EmptyView,
  EntityContainer,
  EntityHeader,
  EntityItem,
  EntityList,
  EntityPagination,
  ErrorView,
  LoadingView,
} from "@/components/entity-components";
import type { ExecutionStatus } from "@/generated/prisma/enums";
import { useSuspenseExecutions } from "../hooks/use-executions";
import { useExecutionsParams } from "../hooks/use-executions-params";

export const ExecutionStatusIcon = ({
  status,
  className = "size-5",
}: {
  status: ExecutionStatus;
  className?: string;
}) => {
  if (status === "SUCCESS") {
    return <CheckCircle2Icon className={`${className} text-status-success`} />;
  }
  if (status === "FAILED") {
    return <XCircleIcon className={`${className} text-status-error`} />;
  }
  return (
    <Loader2Icon className={`${className} text-status-running animate-spin`} />
  );
};

export const formatExecutionDuration = (startedAt: Date, completedAt: Date) =>
  `${(Math.max(0, completedAt.getTime() - startedAt.getTime()) / 1000).toFixed(1)}s`;

export const ExecutionsList = () => {
  const executions = useSuspenseExecutions();

  return (
    <EntityList
      items={executions.data.items}
      getKey={(execution) => execution.id}
      renderItem={(execution) => <ExecutionItem data={execution} />}
      emptyView={<ExecutionsEmpty />}
    />
  );
};

export const ExecutionsHeader = () => {
  return (
    <EntityHeader
      title="Executions"
      description="Every run of your workflows, newest first"
      newButtonLabel=""
    />
  );
};

export const ExecutionsPagination = () => {
  const executions = useSuspenseExecutions();
  const [params, setParams] = useExecutionsParams();

  return (
    <EntityPagination
      disabled={executions.isFetching}
      page={executions.data.page}
      totalPages={executions.data.totalPages}
      onPageChange={(page) => setParams({ ...params, page })}
    />
  );
};

export const ExecutionsContainer = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  return (
    <EntityContainer
      header={<ExecutionsHeader />}
      search={null}
      pagination={<ExecutionsPagination />}
    >
      {children}
    </EntityContainer>
  );
};

export const ExecutionsLoading = () => {
  return <LoadingView message="Loading executions..." />;
};

export const ExecutionsError = () => {
  return <ErrorView message="Error loading executions." />;
};

export const ExecutionsEmpty = () => {
  return (
    <EmptyView message="No executions yet. Run a workflow to see it here." />
  );
};

type ExecutionItemData = ReturnType<
  typeof useSuspenseExecutions
>["data"]["items"][number];

export const ExecutionItem = ({ data }: { data: ExecutionItemData }) => {
  return (
    <EntityItem
      href={`/executions/${data.id}`}
      title={data.workflow?.name ?? "Deleted workflow"}
      subtitle={
        <>
          Started {formatDistanceToNow(data.startedAt, { addSuffix: true })}
          {data.completedAt && (
            <>
              {" "}
              &bull; Took{" "}
              {formatExecutionDuration(data.startedAt, data.completedAt)}
            </>
          )}
        </>
      }
      image={
        <div className="size-8 flex items-center justify-center">
          <ExecutionStatusIcon status={data.status} />
        </div>
      }
    />
  );
};
