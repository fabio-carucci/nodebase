"use client";

import { type Node, type NodeProps, useReactFlow } from "@xyflow/react";
import { memo, useState } from "react";
import { useNodeStatus } from "@/features/executions/hooks/use-node-status";
import { BaseTriggerNode } from "../base-trigger-node";
import { fetchStripeTriggerRealtimeToken } from "./actions";
import { StripeDialog } from "./dialog";

type StripeTriggerNodeType = Node<{ credentialId?: string }>;

export const StripeTriggerNode = memo(
  (props: NodeProps<StripeTriggerNodeType>) => {
    const [dialogOpen, setDialogOpen] = useState(false);
    const { setNodes } = useReactFlow();

    const { status: nodeStatus, error: nodeError } = useNodeStatus({
      nodeId: props.id,
      refreshToken: fetchStripeTriggerRealtimeToken,
    });
    const handleOpenSettings = () => setDialogOpen(true);
    const handleCredentialChange = (credentialId: string) =>
      setNodes((nodes) =>
        nodes.map((node) =>
          node.id === props.id
            ? { ...node, data: { ...node.data, credentialId } }
            : node,
        ),
      );

    return (
      <>
        <BaseTriggerNode
          {...props}
          id={props.id}
          icon="/logos/stripe.svg"
          name="Stripe"
          description={
            props.data?.credentialId
              ? "When Stripe event is captured"
              : "Choose a signing secret"
          }
          status={nodeStatus}
          errorMessage={nodeError}
          onSettings={handleOpenSettings}
          onDoubleClick={handleOpenSettings}
        />
        <StripeDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          credentialId={props.data?.credentialId}
          onCredentialChange={handleCredentialChange}
        />
      </>
    );
  },
);

StripeTriggerNode.displayName = "StripeTriggerNode";
