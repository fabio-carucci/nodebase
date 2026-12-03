import type { Metadata } from "next";
import { headers } from "next/headers";
import { Suspense } from "react";
import { ErrorBoundary } from "react-error-boundary";
import {
  Editor,
  EditorError,
  EditorLoading,
} from "@/features/editor/components/editor";
import { EditorHeader } from "@/features/editor/components/editor-header";
import { prefetchWorkflow } from "@/features/workflows/server/prefetch";
import { auth } from "@/lib/auth";
import { requireAuth } from "@/lib/auth-utils";
import prisma from "@/lib/database";
import { HydrateClient } from "@/trpc/server";

interface Props {
  params: Promise<{ workflowId: string }>;
}

export const generateMetadata = async ({
  params,
}: Props): Promise<Metadata> => {
  const { workflowId } = await params;
  const session = await auth.api.getSession({ headers: await headers() });
  const workflow = session
    ? await prisma.workflow.findFirst({
        where: { id: workflowId, userId: session.user.id },
        select: { name: true },
      })
    : null;
  return { title: workflow?.name ?? "Workflow" };
};

const WorkflowIdPage = async ({ params }: Props) => {
  await requireAuth();

  const { workflowId } = await params;
  prefetchWorkflow(workflowId);

  return (
    <HydrateClient>
      <ErrorBoundary fallback={<EditorError />}>
        <Suspense fallback={<EditorLoading />}>
          <EditorHeader workflowId={workflowId} />
          <main className="flex-1">
            <Editor workflowId={workflowId} />
          </main>
        </Suspense>
      </ErrorBoundary>
    </HydrateClient>
  );
};

export default WorkflowIdPage;
