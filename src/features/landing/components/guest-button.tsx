"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { signInAsGuest } from "@/features/auth/lib/social-sign-in";
import { cn } from "@/lib/utils";

/** Starts a guest session and opens the workflows, where two examples wait. */
export const GuestButton = ({
  className,
  size,
}: {
  className?: string;
  size?: "default" | "sm" | "lg";
}) => {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  return (
    <Button
      size={size}
      disabled={pending}
      className={cn(
        "bg-brand-cta text-brand-cta-foreground hover:bg-brand-cta/85",
        className,
      )}
      onClick={async () => {
        setPending(true);
        if (await signInAsGuest()) router.push("/workflows");
        else setPending(false);
      }}
    >
      {pending ? "Starting…" : "Try as guest"}
    </Button>
  );
};
