"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useUIStore } from "@/store/ui-store";

interface ShortcutOptions {
  repoId?: string;
  branch?: string;
}

export function useKeyboardShortcuts({ repoId, branch }: ShortcutOptions = {}) {
  const router = useRouter();
  const { setCommandPaletteOpen, toggleSidebar, setSettingsOpen, toggleTheme } =
    useUIStore();
  const lastKeyRef = useRef<string>("");
  const lastKeyTimeRef = useRef<number>(0);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      // Skip if typing in an input/textarea
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      // Cmd/Ctrl shortcuts
      if (e.metaKey || e.ctrlKey) {
        switch (e.key) {
          case "k":
            e.preventDefault();
            setCommandPaletteOpen(true);
            return;
          case ",":
            e.preventDefault();
            setSettingsOpen(true);
            return;
          case "b":
            e.preventDefault();
            toggleSidebar();
            return;
        }
      }

      // Skip meta key combos for single-key shortcuts
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const now = Date.now();

      // Single-key shortcuts (only in repo context)
      if (repoId) {
        switch (e.key) {
          case "t":
            e.preventDefault();
            router.push(`/repo/${repoId}`);
            return;
          case "c":
            e.preventDefault();
            router.push(`/repo/${repoId}/commits/${branch || "main"}`);
            return;
          case "s":
            e.preventDefault();
            router.push(`/repo/${repoId}/search`);
            return;
          case "i":
            e.preventDefault();
            router.push(`/repo/${repoId}/insights`);
            return;
        }

        // Double-key: g g → go to repo root
        if (e.key === "g") {
          if (lastKeyRef.current === "g" && now - lastKeyTimeRef.current < 500) {
            e.preventDefault();
            router.push(`/repo/${repoId}`);
            lastKeyRef.current = "";
            return;
          }
        }
      }

      lastKeyRef.current = e.key;
      lastKeyTimeRef.current = now;
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [
    repoId,
    branch,
    router,
    setCommandPaletteOpen,
    toggleSidebar,
    setSettingsOpen,
    toggleTheme,
  ]);
}
