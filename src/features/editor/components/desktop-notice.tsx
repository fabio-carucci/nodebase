"use client";

import { MonitorIcon, XIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

/** Below 768px only: the canvas is usable on a phone, but cramped. */
export const DesktopNotice = () => {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;

  return (
    <div className="flex items-center gap-3 rounded-md border bg-card py-1.5 pr-1.5 pl-3 text-sm text-card-foreground shadow-sm md:hidden">
      <MonitorIcon className="size-4 shrink-0 text-primary" />
      <p>Nodebase&apos;s editor works best on a larger screen.</p>
      <Button
        size="icon-sm"
        variant="ghost"
        aria-label="Dismiss"
        onClick={() => setDismissed(true)}
      >
        <XIcon className="size-4" />
      </Button>
    </div>
  );
};
