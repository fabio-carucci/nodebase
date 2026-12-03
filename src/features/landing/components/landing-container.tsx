import { cn } from "@/lib/utils";

/** Same width and side padding as the app's `PageContainer`. */
export const LandingContainer = ({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) => (
  <div className={cn("mx-auto w-full max-w-7xl px-4 md:px-10", className)}>
    {children}
  </div>
);
