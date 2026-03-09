"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import {
  FileText,
  Plus,
  Minus,
  Columns,
  AlignJustify,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { useUIStore } from "@/store/ui-store";

const MonacoDiffEditor = dynamic(
  () => import("@monaco-editor/react").then((mod) => mod.DiffEditor),
  { ssr: false, loading: () => <DiffSkeleton /> }
);

interface DiffViewerProps {
  repoId: string;
  hash: string;
  filePath: string;
  status: string;
  additions: number;
  deletions: number;
  defaultCollapsed?: boolean;
}

interface DiffData {
  oldContent: string;
  newContent: string;
  patch: string;
}

export function DiffViewer({
  repoId,
  hash,
  filePath,
  status,
  additions,
  deletions,
  defaultCollapsed = false,
}: DiffViewerProps) {
  const [diffData, setDiffData] = useState<DiffData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [mode, setMode] = useState<"unified" | "split">("unified");
  const appTheme = useUIStore((s) => s.theme);

  useEffect(() => {
    if (collapsed) return;
    if (diffData) return;

    async function load() {
      setLoading(true);
      try {
        const p = new URLSearchParams({ repo: repoId, hash, path: filePath });
        const res = await fetch(`/api/diff?${p}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setDiffData(data);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load diff");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [repoId, hash, filePath, collapsed, diffData]);

  const fileName = filePath.split("/").pop() || filePath;
  const ext = fileName.split(".").pop() || "";
  const language = mapExtToLanguage(ext);

  return (
    <div
      className="rounded-lg overflow-hidden"
      style={{ border: "1px solid var(--border)" }}
    >
      {/* File Header */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="flex items-center gap-3 w-full px-4 py-2.5 text-left transition-colors hover:bg-[var(--card-hover)]"
        style={{ background: "var(--card)" }}
      >
        {collapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
        <FileText size={14} style={{ color: statusColor(status) }} />
        <span className="text-sm flex-1 truncate">{filePath}</span>
        <span
          className="text-xs px-1.5 py-0.5 rounded uppercase font-medium"
          style={{
            background: statusBg(status),
            color: statusColor(status),
          }}
        >
          {status}
        </span>
        <div className="flex items-center gap-2 text-xs ml-2">
          {additions > 0 && (
            <span className="flex items-center gap-0.5" style={{ color: "var(--success)" }}>
              <Plus size={11} />
              {additions}
            </span>
          )}
          {deletions > 0 && (
            <span className="flex items-center gap-0.5" style={{ color: "var(--danger)" }}>
              <Minus size={11} />
              {deletions}
            </span>
          )}
        </div>
      </button>

      {/* Diff Content */}
      {!collapsed && (
        <div>
          {/* Mode Toggle */}
          <div
            className="flex items-center justify-end gap-1 px-3 py-1.5 border-t border-b"
            style={{ borderColor: "var(--border)", background: "var(--background)" }}
          >
            <button
              onClick={() => setMode("unified")}
              className="flex items-center gap-1 px-2 py-1 rounded text-xs transition-colors"
              style={{
                background: mode === "unified" ? "var(--card-hover)" : "transparent",
                color: mode === "unified" ? "var(--foreground)" : "var(--muted)",
              }}
            >
              <AlignJustify size={12} />
              Unified
            </button>
            <button
              onClick={() => setMode("split")}
              className="flex items-center gap-1 px-2 py-1 rounded text-xs transition-colors"
              style={{
                background: mode === "split" ? "var(--card-hover)" : "transparent",
                color: mode === "split" ? "var(--foreground)" : "var(--muted)",
              }}
            >
              <Columns size={12} />
              Split
            </button>
          </div>

          {loading && <DiffSkeleton />}

          {error && (
            <div className="p-4">
              <p className="text-xs" style={{ color: "var(--danger)" }}>{error}</p>
            </div>
          )}

          {diffData && mode === "split" && (
            <div style={{ height: calculateHeight(diffData.newContent || diffData.oldContent) }}>
              <MonacoDiffEditor
                original={diffData.oldContent}
                modified={diffData.newContent}
                language={language}
                theme={appTheme === "dark" ? "vs-dark" : "vs"}
                options={{
                  readOnly: true,
                  renderSideBySide: true,
                  minimap: { enabled: false },
                  fontSize: 12,
                  lineNumbers: "on",
                  scrollBeyondLastLine: false,
                  contextmenu: false,
                  automaticLayout: true,
                  renderOverviewRuler: false,
                }}
              />
            </div>
          )}

          {diffData && mode === "unified" && (
            <UnifiedDiff patch={diffData.patch} />
          )}
        </div>
      )}
    </div>
  );
}

function UnifiedDiff({ patch }: { patch: string }) {
  if (!patch.trim()) {
    return (
      <div className="p-4 text-center">
        <p className="text-xs" style={{ color: "var(--muted)" }}>
          No changes to display
        </p>
      </div>
    );
  }

  const lines = patch.split("\n");
  // Skip the header lines (diff --git, index, ---, +++)
  let startIdx = 0;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].startsWith("@@")) {
      startIdx = i;
      break;
    }
  }

  const diffLines = lines.slice(startIdx);

  return (
    <div className="overflow-auto text-xs font-mono" style={{ maxHeight: "600px" }}>
      <table className="w-full border-collapse">
        <tbody>
          {diffLines.map((line, i) => {
            let bg = "transparent";
            let color = "var(--foreground)";
            let prefix = " ";

            if (line.startsWith("@@")) {
              bg = "rgba(88, 166, 255, 0.08)";
              color = "var(--accent)";
              prefix = "";
            } else if (line.startsWith("+")) {
              bg = "rgba(63, 185, 80, 0.12)";
              color = "var(--success)";
              prefix = "+";
            } else if (line.startsWith("-")) {
              bg = "rgba(248, 81, 73, 0.12)";
              color = "var(--danger)";
              prefix = "-";
            }

            return (
              <tr key={i} style={{ background: bg }}>
                <td
                  className="px-2 py-0 text-right select-none"
                  style={{
                    color: "var(--muted)",
                    width: "1%",
                    whiteSpace: "nowrap",
                    opacity: 0.6,
                  }}
                >
                  {i + 1}
                </td>
                <td
                  className="px-1 py-0 select-none"
                  style={{ color, width: "1%", whiteSpace: "nowrap" }}
                >
                  {line.startsWith("@@") ? "" : prefix}
                </td>
                <td className="px-2 py-0" style={{ color, whiteSpace: "pre" }}>
                  {line.startsWith("@@")
                    ? line
                    : line.startsWith("+") || line.startsWith("-")
                    ? line.substring(1)
                    : line}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function DiffSkeleton() {
  return (
    <div className="p-4 space-y-1.5">
      {Array.from({ length: 10 }).map((_, i) => (
        <div
          key={i}
          className="h-4 rounded animate-pulse"
          style={{
            background: "var(--card)",
            width: `${Math.random() * 60 + 20}%`,
          }}
        />
      ))}
    </div>
  );
}

function calculateHeight(content: string): string {
  const lines = content.split("\n").length;
  const height = Math.min(Math.max(lines * 19 + 20, 200), 600);
  return `${height}px`;
}

function statusColor(status: string): string {
  switch (status) {
    case "added": return "var(--success)";
    case "deleted": return "var(--danger)";
    case "renamed": return "var(--warning)";
    default: return "var(--accent)";
  }
}

function statusBg(status: string): string {
  switch (status) {
    case "added": return "rgba(63, 185, 80, 0.1)";
    case "deleted": return "rgba(248, 81, 73, 0.1)";
    case "renamed": return "rgba(210, 153, 34, 0.1)";
    default: return "rgba(88, 166, 255, 0.1)";
  }
}

function mapExtToLanguage(ext: string): string {
  const map: Record<string, string> = {
    ts: "typescript", tsx: "typescript", js: "javascript", jsx: "javascript",
    py: "python", rb: "ruby", go: "go", rs: "rust", java: "java",
    json: "json", yaml: "yaml", yml: "yaml", md: "markdown", html: "html",
    css: "css", scss: "scss", sh: "shell", bash: "shell",
    c: "c", cpp: "cpp", h: "c", hpp: "cpp", cs: "csharp", php: "php",
    sql: "sql", xml: "xml", toml: "toml", vue: "vue", svelte: "svelte",
  };
  return map[ext.toLowerCase()] || "plaintext";
}
