"use client";

import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { SidebarMenuButton, SidebarMenuItem } from "./ui/sidebar";

const THEMES = [
  { value: "system", label: "System theme", icon: MonitorIcon },
  { value: "light", label: "Light theme", icon: SunIcon },
  { value: "dark", label: "Dark theme", icon: MoonIcon },
] as const;

/** Sidebar entry that cycles system → light → dark. */
export const ThemeToggle = () => {
  const { theme, setTheme } = useTheme();
  // The stored theme is only known in the browser: rendering it before mount
  // would not match the server HTML.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const index = Math.max(
    0,
    THEMES.findIndex((t) => t.value === (mounted ? theme : "system")),
  );
  const current = THEMES[index];
  const next = THEMES[(index + 1) % THEMES.length];

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        tooltip={current.label}
        onClick={() => setTheme(next.value)}
        aria-label={`${current.label}. Switch to ${next.label.toLowerCase()}`}
        className="gap-x-4 h-10 px-4"
      >
        <current.icon className="size-4" />
        <span>{current.label}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
};
