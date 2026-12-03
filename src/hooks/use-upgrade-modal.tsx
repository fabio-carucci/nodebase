import { TRPCClientError } from "@trpc/client";
import { useState } from "react";
import { UpgradeModal } from "@/components/upgrade-modal";

export const useUpgradeModal = () => {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>();

  const openModal = (message?: string) => {
    setReason(message);
    setOpen(true);
  };

  const handleError = (error: unknown): boolean => {
    if (error instanceof TRPCClientError && error.data?.code === "FORBIDDEN") {
      openModal(error.message);
      return true;
    }
    return false;
  };

  const modal = (
    <UpgradeModal open={open} onOpenChange={setOpen} reason={reason} />
  );
  return { handleError, openModal, modal };
};
