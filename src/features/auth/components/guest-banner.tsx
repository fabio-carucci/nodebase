"use client";

import Link from "next/link";
import { usePlan } from "@/features/plans/hooks/use-plan";

export const GuestBanner = () => {
  const { data: plan } = usePlan();

  if (!plan?.isGuest) return null;

  return (
    <p className="text-sm text-muted-foreground">
      You're exploring as a guest. Your work is kept for 7 days.{" "}
      <Link href="/signup" className="text-primary underline">
        Create an account
      </Link>{" "}
      to keep it.
    </p>
  );
};
