"use client";

import { GitBranch, FolderPlus, Search, Settings, Sun, Moon } from "lucide-react";
import { useUIStore } from "@/store/ui-store";

interface TopNavProps {
  onAddRepo: () => void;
}

export function TopNav({ onAddRepo }: TopNavProps) {
  const setCommandPaletteOpen = useUIStore((s) => s.setCommandPaletteOpen);
  const setSettingsOpen = useUIStore((s) => s.setSettingsOpen);
  const theme = useUIStore((s) => s.theme);
  const toggleTheme = useUIStore((s) => s.toggleTheme);

  return (
    <header
      className="flex items-center justify-between px-4 border-b select-none"
      style={{
        height: "var(--topnav-height)",
        background: "var(--card)",
        borderColor: "var(--border)",
      }}
    >
      <div className="flex items-center gap-3">
        <GitBranch size={20} style={{ color: "var(--accent)" }} />
        <span className="font-semibold text-sm tracking-tight">
          RepoStudio
        </span>
      </div>

      <div className="flex items-center gap-1">
        <button
          onClick={onAddRepo}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs transition-colors hover:bg-[var(--card-hover)]"
          style={{ color: "var(--foreground)" }}
          title="Add Repository"
        >
          <FolderPlus size={14} />
          <span className="hidden sm:inline">Add Repo</span>
        </button>

        <button
          onClick={() => setCommandPaletteOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs transition-colors hover:bg-[var(--card-hover)]"
          style={{ color: "var(--muted)" }}
          title="Command Palette (⌘K)"
        >
          <Search size={14} />
          <span className="hidden sm:inline">Search</span>
          <kbd
            className="ml-1 px-1.5 py-0.5 rounded text-[10px] hidden sm:inline-block"
            style={{
              background: "var(--background)",
              border: "1px solid var(--border)",
              color: "var(--muted)",
            }}
          >
            ⌘K
          </kbd>
        </button>

        <button
          onClick={toggleTheme}
          className="p-1.5 rounded-md transition-colors hover:bg-[var(--card-hover)]"
          style={{ color: "var(--muted)" }}
          title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
        >
          {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
        </button>

        <button
          onClick={() => setSettingsOpen(true)}
          className="p-1.5 rounded-md transition-colors hover:bg-[var(--card-hover)]"
          style={{ color: "var(--muted)" }}
          title="Settings (⌘,)"
        >
          <Settings size={14} />
        </button>
      </div>
    </header>
  );
}
