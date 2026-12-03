import { GuestBanner } from "@/features/auth/components/guest-banner";
import { SidebarTrigger } from "./ui/sidebar";

export const AppHeader = () => {
  return (
    <header className="flex h-14 shrink-0 items-center gap-4 border-b px-4 bg-background">
      <SidebarTrigger />
      <GuestBanner />
    </header>
  );
};
