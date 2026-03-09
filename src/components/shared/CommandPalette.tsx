"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  FolderOpen,
  GitBranch,
  GitCommitHorizontal,
  Tag,
  BarChart3,
  Files,
  Settings,
  Sun,
  Moon,
  PanelLeftClose,
} from "lucide-react";
import { Command } from "cmdk";
import { useUIStore } from "@/store/ui-store";
import { useRepoStore } from "@/store/repo-store";
import type { Repository } from "@/types/repo";

interface CommandPaletteProps {
  currentRepoId?: string;
  currentBranch?: string;
}

export function CommandPalette({
  currentRepoId,
  currentBranch,
}: CommandPaletteProps) {
  const router = useRouter();
  const { commandPaletteOpen, setCommandPaletteOpen, toggleTheme, theme, toggleSidebar, setSettingsOpen } =
    useUIStore();
  const { repos, openTabs } = useRepoStore();
  const [allRepos, setAllRepos] = useState<Repository[]>([]);

  // Fetch repos for the palette
  useEffect(() => {
    if (!commandPaletteOpen) return;
    async function load() {
      try {
        const res = await fetch("/api/repos");
        const data = await res.json();
        if (data.repos) setAllRepos(data.repos);
      } catch {
        // ignore
      }
    }
    load();
  }, [commandPaletteOpen]);

  // Keyboard shortcut: Cmd+K
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setCommandPaletteOpen(!commandPaletteOpen);
      }
      if (e.key === "," && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setSettingsOpen(true);
      }
      if (e.key === "b" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        toggleSidebar();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [commandPaletteOpen, setCommandPaletteOpen, setSettingsOpen, toggleSidebar]);

  const runAndClose = useCallback(
    (fn: () => void) => {
      fn();
      setCommandPaletteOpen(false);
    },
    [setCommandPaletteOpen]
  );

  if (!commandPaletteOpen) return null;

  const branch = currentBranch || "main";

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[20vh]"
      style={{ background: "rgba(0,0,0,0.5)" }}
      onClick={() => setCommandPaletteOpen(false)}
    >
      <div
        className="w-full max-w-lg rounded-xl overflow-hidden shadow-2xl"
        style={{
          background: "var(--card)",
          border: "1px solid var(--border)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <Command
          className="[&_[cmdk-input]]:bg-transparent [&_[cmdk-input]]:outline-none [&_[cmdk-input]]:w-full"
          loop
        >
          <div
            className="flex items-center gap-3 px-4 py-3 border-b"
            style={{ borderColor: "var(--border)" }}
          >
            <Search size={16} style={{ color: "var(--muted)" }} />
            <Command.Input
              placeholder="Type a command or search..."
              className="flex-1 text-sm bg-transparent outline-none"
              style={{ color: "var(--foreground)" }}
              autoFocus
            />
            <kbd
              className="px-1.5 py-0.5 rounded text-[10px]"
              style={{
                background: "var(--background)",
                border: "1px solid var(--border)",
                color: "var(--muted)",
              }}
            >
              ESC
            </kbd>
          </div>

          <Command.List
            className="max-h-80 overflow-auto p-2"
            style={{ color: "var(--foreground)" }}
          >
            <Command.Empty className="py-6 text-center text-sm" style={{ color: "var(--muted)" }}>
              No results found.
            </Command.Empty>

            {/* Navigation Commands (when inside a repo) */}
            {currentRepoId && (
              <Command.Group
                heading={
                  <span className="text-xs font-medium px-2" style={{ color: "var(--muted)" }}>
                    Navigation
                  </span>
                }
              >
                <CommandItem
                  icon={<Files size={14} />}
                  label="Go to Files"
                  onSelect={() =>
                    runAndClose(() => router.push(`/repo/${currentRepoId}`))
                  }
                />
                <CommandItem
                  icon={<GitCommitHorizontal size={14} />}
                  label="Go to Commits"
                  onSelect={() =>
                    runAndClose(() =>
                      router.push(`/repo/${currentRepoId}/commits/${branch}`)
                    )
                  }
                />
                <CommandItem
                  icon={<GitBranch size={14} />}
                  label="Go to Branches"
                  onSelect={() =>
                    runAndClose(() =>
                      router.push(`/repo/${currentRepoId}/branches`)
                    )
                  }
                />
                <CommandItem
                  icon={<Tag size={14} />}
                  label="Go to Tags"
                  onSelect={() =>
                    runAndClose(() =>
                      router.push(`/repo/${currentRepoId}/tags`)
                    )
                  }
                />
                <CommandItem
                  icon={<Search size={14} />}
                  label="Go to Search"
                  onSelect={() =>
                    runAndClose(() =>
                      router.push(`/repo/${currentRepoId}/search`)
                    )
                  }
                />
                <CommandItem
                  icon={<BarChart3 size={14} />}
                  label="Go to Insights"
                  onSelect={() =>
                    runAndClose(() =>
                      router.push(`/repo/${currentRepoId}/insights`)
                    )
                  }
                />
              </Command.Group>
            )}

            {/* Repos */}
            {allRepos.length > 0 && (
              <Command.Group
                heading={
                  <span className="text-xs font-medium px-2" style={{ color: "var(--muted)" }}>
                    Repositories
                  </span>
                }
              >
                {allRepos.map((repo) => (
                  <CommandItem
                    key={repo.id}
                    icon={<FolderOpen size={14} />}
                    label={repo.name}
                    subtitle={repo.path}
                    onSelect={() =>
                      runAndClose(() => router.push(`/repo/${repo.id}`))
                    }
                  />
                ))}
              </Command.Group>
            )}

            {/* Actions */}
            <Command.Group
              heading={
                <span className="text-xs font-medium px-2" style={{ color: "var(--muted)" }}>
                  Actions
                </span>
              }
            >
              <CommandItem
                icon={theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
                label={`Switch to ${theme === "dark" ? "Light" : "Dark"} Mode`}
                onSelect={() => runAndClose(toggleTheme)}
              />
              <CommandItem
                icon={<PanelLeftClose size={14} />}
                label="Toggle Sidebar"
                shortcut="⌘B"
                onSelect={() => runAndClose(toggleSidebar)}
              />
              <CommandItem
                icon={<Settings size={14} />}
                label="Open Settings"
                shortcut="⌘,"
                onSelect={() =>
                  runAndClose(() => setSettingsOpen(true))
                }
              />
              <CommandItem
                icon={<FolderOpen size={14} />}
                label="Go Home"
                onSelect={() => runAndClose(() => router.push("/"))}
              />
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </div>
  );
}

function CommandItem({
  icon,
  label,
  subtitle,
  shortcut,
  onSelect,
}: {
  icon: React.ReactNode;
  label: string;
  subtitle?: string;
  shortcut?: string;
  onSelect: () => void;
}) {
  return (
    <Command.Item
      onSelect={onSelect}
      className="flex items-center gap-3 px-3 py-2 rounded-md text-sm cursor-pointer transition-colors data-[selected=true]:bg-[var(--card-hover)]"
    >
      <span style={{ color: "var(--muted)" }}>{icon}</span>
      <span className="flex-1">{label}</span>
      {subtitle && (
        <span className="text-xs truncate max-w-48" style={{ color: "var(--muted)" }}>
          {subtitle}
        </span>
      )}
      {shortcut && (
        <kbd
          className="px-1.5 py-0.5 rounded text-[10px]"
          style={{
            background: "var(--background)",
            border: "1px solid var(--border)",
            color: "var(--muted)",
          }}
        >
          {shortcut}
        </kbd>
      )}
    </Command.Item>
  );
}
