"use client";

import { X, Sun, Moon, Monitor } from "lucide-react";
import { useUIStore } from "@/store/ui-store";
import type { Theme } from "@/store/ui-store";

export function SettingsModal() {
  const { settingsOpen, setSettingsOpen, theme, setTheme } = useUIStore();

  if (!settingsOpen) return null;

  const themes: { id: Theme; label: string; icon: React.ReactNode }[] = [
    { id: "light", label: "Light", icon: <Sun size={16} /> },
    { id: "dark", label: "Dark", icon: <Moon size={16} /> },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,0.6)" }}
      onClick={() => setSettingsOpen(false)}
    >
      <div
        className="w-full max-w-md rounded-lg overflow-hidden"
        style={{
          background: "var(--card)",
          border: "1px solid var(--border)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-4 border-b"
          style={{ borderColor: "var(--border)" }}
        >
          <h2 className="text-base font-semibold">Settings</h2>
          <button
            onClick={() => setSettingsOpen(false)}
            className="p-1 rounded hover:bg-[var(--card-hover)] transition-colors"
            style={{ color: "var(--muted)" }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-6">
          {/* Theme Section */}
          <div>
            <h3 className="text-sm font-medium mb-3">Appearance</h3>
            <div className="flex gap-3">
              {themes.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTheme(t.id)}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-medium transition-all"
                  style={{
                    background:
                      theme === t.id ? "var(--accent)" : "var(--background)",
                    color: theme === t.id ? "#fff" : "var(--foreground)",
                    border:
                      theme === t.id
                        ? "1px solid var(--accent)"
                        : "1px solid var(--border)",
                  }}
                >
                  {t.icon}
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* About Section */}
          <div>
            <h3 className="text-sm font-medium mb-2">About</h3>
            <div className="space-y-1.5 text-xs" style={{ color: "var(--muted)" }}>
              <p>RepoStudio v1.0.0</p>
              <p>A local-first GitHub-style repository explorer.</p>
              <p>Built with Next.js, React, TailwindCSS, and Monaco Editor.</p>
            </div>
          </div>

          {/* Keyboard Shortcuts */}
          <div>
            <h3 className="text-sm font-medium mb-2">Keyboard Shortcuts</h3>
            <div className="space-y-1.5">
              {[
                { keys: "⌘ K", desc: "Command Palette" },
                { keys: "⌘ B", desc: "Toggle Sidebar" },
                { keys: "⌘ ,", desc: "Settings" },
              ].map((s) => (
                <div
                  key={s.keys}
                  className="flex items-center justify-between text-xs"
                >
                  <span style={{ color: "var(--muted)" }}>{s.desc}</span>
                  <kbd
                    className="px-2 py-0.5 rounded"
                    style={{
                      background: "var(--background)",
                      border: "1px solid var(--border)",
                      color: "var(--muted)",
                    }}
                  >
                    {s.keys}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
