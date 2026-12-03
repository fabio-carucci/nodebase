import { FlaskConicalIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useExecuteWorkflow } from "@/features/workflows/hooks/use-workflows";
import { useUpgradeModal } from "@/hooks/use-upgrade-modal";

export const ExecuteWorkflowButton = ({
  workflowId,
}: {
  workflowId: string;
}) => {
  const executeWorkflow = useExecuteWorkflow();
  const { handleError, modal } = useUpgradeModal();

  const handleExecuteWorkflow = () => {
    executeWorkflow.mutate({ id: workflowId }, { onError: handleError });
  };
  return (
    <>
      {modal}
      <Button
        size="lg"
        onClick={handleExecuteWorkflow}
        disabled={executeWorkflow.isPending}
      >
        <FlaskConicalIcon className="size-4" />
        Execute Workflow
      </Button>
    </>
  );
};
