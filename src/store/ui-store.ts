"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { SidebarSection } from "@/types/ui";

export type Theme = "dark" | "light";

interface UIState {
  sidebarSection: SidebarSection;
  sidebarCollapsed: boolean;
  commandPaletteOpen: boolean;
  settingsOpen: boolean;
  theme: Theme;

  setSidebarSection: (section: SidebarSection) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      sidebarSection: "files",
      sidebarCollapsed: false,
      commandPaletteOpen: false,
      settingsOpen: false,
      theme: "dark",

      setSidebarSection: (section) => set({ sidebarSection: section }),
      toggleSidebar: () =>
        set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setSidebarCollapsed: (collapsed) =>
        set({ sidebarCollapsed: collapsed }),
      setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
      setSettingsOpen: (open) => set({ settingsOpen: open }),
      setTheme: (theme) => set({ theme }),
      toggleTheme: () =>
        set((state) => ({ theme: state.theme === "dark" ? "light" : "dark" })),
    }),
    {
      name: "repostudio-ui",
      partialize: (state) => ({
        sidebarSection: state.sidebarSection,
        sidebarCollapsed: state.sidebarCollapsed,
        theme: state.theme,
      }),
    }
  )
);
