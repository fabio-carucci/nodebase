"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  CreditCardIcon,
  FolderOpenIcon,
  HistoryIcon,
  KeyIcon,
  LogOutIcon,
  ShieldIcon,
  StarIcon,
  Trash2Icon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { DeleteAccountDialog } from "@/features/auth/components/delete-account-dialog";
import { usePlan } from "@/features/plans/hooks/use-plan";
import { useHasActiveSubscription } from "@/features/subscriptions/hooks/use-subscription";
import { useUpgradeModal } from "@/hooks/use-upgrade-modal";
import { authClient } from "@/lib/auth-client";
import { ThemeToggle } from "./theme-toggle";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "./ui/sidebar";

const menuItems = [
  {
    title: "Main",
    items: [
      {
        title: "Workflows",
        icon: FolderOpenIcon,
        url: "/workflows",
      },
      {
        title: "Credentials",
        icon: KeyIcon,
        url: "/credentials",
      },
      {
        title: "Executions",
        icon: HistoryIcon,
        url: "/executions",
      },
    ],
  },
];

export const AppSidebar = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { hasActiveSubscription, isLoading } = useHasActiveSubscription();
  const { data: plan } = usePlan();
  const { openModal, modal } = useUpgradeModal();
  const queryClient = useQueryClient();
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenuItem>
          <SidebarMenuButton asChild className="gap-x-4 h-10 px-4">
            <Link href="/workflows" prefetch>
              <Image src="/logo.svg" alt="Nodebase" width={30} height={30} />
              <span className="text-sm font-semibold">Nodebase</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarHeader>
      <SidebarContent>
        {menuItems.map((group) => (
          <SidebarGroup key={group.title}>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      tooltip={item.title}
                      isActive={
                        item.url === "/"
                          ? pathname === "/"
                          : pathname.startsWith(item.url)
                      }
                      asChild
                      className="gap-x-4 h-10 px-4"
                    >
                      <Link href={item.url} prefetch>
                        <item.icon />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter>
        {modal}
        <DeleteAccountDialog open={deleteOpen} onOpenChange={setDeleteOpen} />
        {plan && (
          <p className="px-4 text-xs text-sidebar-foreground/85 group-data-[collapsible=icon]:hidden">
            Runs today {plan.usage.executionsToday}/
            {plan.limits.executionsPerDay}
          </p>
        )}
        <SidebarMenu>
          <ThemeToggle />
          {!hasActiveSubscription && !isLoading && (
            <SidebarMenuItem>
              <SidebarMenuButton
                tooltip="Upgrade to Pro"
                onClick={() => openModal()}
                className="gap-x-4 h-10 px-4"
              >
                <StarIcon className="size-4" />
                <span>Upgrade to Pro</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )}
          {!plan?.isGuest && (
            <SidebarMenuItem>
              <SidebarMenuButton
                tooltip="Billing Portal"
                onClick={() => authClient.customer.portal()}
                className="gap-x-4 h-10 px-4"
              >
                <CreditCardIcon className="size-4" />
                <span>Billing Portal</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )}
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip="Sign out"
              onClick={async () => {
                // Asked of the session, not the plan query, which may still
                // be loading: a guest who signs out loses their work.
                const { data: session } = await authClient.getSession();
                if (
                  session?.user.isAnonymous &&
                  !window.confirm(
                    "Signing out of a guest session discards your workflows and credentials. Sign out anyway?",
                  )
                ) {
                  return;
                }
                authClient.signOut({
                  fetchOptions: {
                    onSuccess: () => {
                      queryClient.removeQueries({ queryKey: ["subscription"] });
                      router.push("/login");
                    },
                  },
                });
              }}
              className="gap-x-4 h-10 px-4"
            >
              <LogOutIcon className="size-4" />
              <span>Sign out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip="Delete account"
              onClick={() => setDeleteOpen(true)}
              className="gap-x-4 h-10 px-4"
            >
              <Trash2Icon className="size-4" />
              <span>Delete account</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip="Privacy"
              asChild
              className="gap-x-4 h-10 px-4"
            >
              <Link href="/privacy">
                <ShieldIcon className="size-4" />
                <span>Privacy</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
};
