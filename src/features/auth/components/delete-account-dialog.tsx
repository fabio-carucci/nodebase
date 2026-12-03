"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

const CONFIRMATION = "delete";

/** Deletes the signed-in account, guest or not, after the user types "delete". */
export const DeleteAccountDialog = ({
  open,
  onOpenChange,
  isGuest,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isGuest: boolean;
}) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [typed, setTyped] = useState("");
  const [pending, setPending] = useState(false);

  const deleteAccount = async () => {
    setPending(true);
    const { error } = await authClient.deleteUser();
    if (error) {
      setPending(false);
      toast.error(
        error.code === "SESSION_EXPIRED"
          ? "Log out and log in again, then delete your account. Deleting needs a session from the last 24 hours."
          : (error.message ?? "Could not delete your account"),
      );
      return;
    }
    queryClient.clear();
    toast.success("Account deleted");
    router.push("/");
  };

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setTyped("");
        onOpenChange(next);
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete account</AlertDialogTitle>
          <AlertDialogDescription>
            {isGuest
              ? "This deletes your guest session with its workflows, credentials and runs."
              : "This deletes your account with its workflows, credentials and runs, and your billing profile. It cannot be undone."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="grid gap-2">
          <Label htmlFor="delete-confirmation">
            Type {CONFIRMATION} to confirm
          </Label>
          <Input
            id="delete-confirmation"
            autoComplete="off"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
          />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <Button
            variant="destructive"
            disabled={typed.trim().toLowerCase() !== CONFIRMATION || pending}
            onClick={deleteAccount}
          >
            {pending ? "Deleting…" : "Delete account"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
