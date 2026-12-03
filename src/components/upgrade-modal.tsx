"use client";

import Link from "next/link";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { usePlan } from "@/features/plans/hooks/use-plan";
import { authClient } from "@/lib/auth-client";

interface UpgradeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The server's reason for blocking the action, shown above the offer. */
  reason?: string;
}

export const UpgradeModal = ({
  open,
  onOpenChange,
  reason,
}: UpgradeModalProps) => {
  const { data: plan } = usePlan();
  const pro = plan?.proLimits;
  // Upgrading cannot help a Pro user at their own limits or a paused service.
  const upgradeHelps = plan?.plan !== "PRO" && !/paused/i.test(reason ?? "");

  if (!upgradeHelps && !plan?.isGuest) {
    return (
      <AlertDialog open={open} onOpenChange={onOpenChange}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Limit reached</AlertDialogTitle>
            <AlertDialogDescription>{reason}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction>OK</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    );
  }

  if (plan?.isGuest) {
    return (
      <AlertDialog open={open} onOpenChange={onOpenChange}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Create an account to upgrade</AlertDialogTitle>
            <AlertDialogDescription>
              {reason && <span className="block mb-2">{reason}</span>}
              Guests stay on the Free plan. Create an account to keep your
              workflows and unlock Pro.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Not now</AlertDialogCancel>
            <AlertDialogAction asChild>
              <Link href="/signup">Create account</Link>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    );
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Upgrade to Pro</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-3 text-sm text-muted-foreground">
              {reason && <p>{reason}</p>}
              {pro && (
                <ul className="list-disc pl-5 space-y-1">
                  <li>Up to {pro.workflows} workflows</li>
                  <li>Unlimited credentials</li>
                  <li>{pro.executionsPerDay} runs a day</li>
                  <li>Google Form and Stripe triggers</li>
                </ul>
              )}
              <p className="rounded-md border border-dashed p-3">
                Sandbox checkout: pay with card{" "}
                <span className="font-mono">4242 4242 4242 4242</span>, any
                future date and any CVC. No real payment is made.
              </p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => authClient.checkout({ slug: "Nodebase-Pro" })}
          >
            Upgrade Now
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
