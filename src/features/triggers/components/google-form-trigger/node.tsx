"use client";

import type { NodeProps } from "@xyflow/react";
import { memo, useState } from "react";
import { useNodeStatus } from "@/features/executions/hooks/use-node-status";
import { BaseTriggerNode } from "../base-trigger-node";
import { fetchGoogleFormTriggerRealtimeToken } from "./actions";
import { GoogleFormDialog } from "./dialog";

export const GoogleFormTriggerNode = memo((props: NodeProps) => {
  const [dialogOpen, setDialogOpen] = useState(false);

  const { status: nodeStatus, error: nodeError } = useNodeStatus({
    nodeId: props.id,
    refreshToken: fetchGoogleFormTriggerRealtimeToken,
  });
  const handleOpenSettings = () => setDialogOpen(true);

  return (
    <>
      <BaseTriggerNode
        {...props}
        id={props.id}
        icon="/logos/googleform.svg"
        name="Google Form"
        description="When form is submitting"
        status={nodeStatus}
        errorMessage={nodeError}
        onSettings={handleOpenSettings}
        onDoubleClick={handleOpenSettings}
      />
      <GoogleFormDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </>
  );
});

GoogleFormTriggerNode.displayName = "GoogleFormTriggerNode";
