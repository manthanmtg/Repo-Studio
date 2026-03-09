"use client";

import { useState, useEffect } from "react";
import { FileCode, User, GitCommitHorizontal } from "lucide-react";
import type { BlameLine } from "@/types/git";

interface BlameViewerProps {
  repoId: string;
  branch: string;
  filePath: string;
  onCommitClick?: (hash: string) => void;
}

export function BlameViewer({
  repoId,
  branch,
  filePath,
  onCommitClick,
}: BlameViewerProps) {
  const [lines, setLines] = useState<BlameLine[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [hoveredHash, setHoveredHash] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError("");
      try {
        const p = new URLSearchParams({ repo: repoId, branch, path: filePath });
        const res = await fetch(`/api/blame?${p}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setLines(data.lines || data);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load blame");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [repoId, branch, filePath]);

  const fileName = filePath.split("/").pop() || filePath;

  if (loading) return <BlameSkeleton />;

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-sm" style={{ color: "var(--danger)" }}>{error}</p>
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-sm" style={{ color: "var(--muted)" }}>No blame data available.</p>
      </div>
    );
  }

  // Collect unique commits for color coding
  const uniqueHashes = [...new Set(lines.map((l) => l.commitHash))];
  const colorMap = buildColorMap(uniqueHashes);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div
        className="flex items-center gap-3 px-4 py-2 border-b"
        style={{ background: "var(--card)", borderColor: "var(--border)" }}
      >
        <FileCode size={16} style={{ color: "var(--accent)" }} />
        <span className="text-sm font-medium">{fileName}</span>
        <span className="text-xs" style={{ color: "var(--muted)" }}>
          Blame · {lines.length} lines
        </span>
      </div>

      {/* Blame content */}
      <div className="flex-1 overflow-auto font-mono text-xs">
        <table className="w-full border-collapse">
          <tbody>
            {lines.map((line) => {
              const isNewGroup =
                line.lineNumber === 1 ||
                lines[line.lineNumber - 2]?.commitHash !== line.commitHash;
              const isHovered = hoveredHash === line.commitHash;

              return (
                <tr
                  key={line.lineNumber}
                  onMouseEnter={() => setHoveredHash(line.commitHash)}
                  onMouseLeave={() => setHoveredHash(null)}
                  style={{
                    background: isHovered
                      ? "var(--card-hover)"
                      : "transparent",
                  }}
                >
                  {/* Blame annotation */}
                  <td
                    className="px-3 py-0 border-r select-none align-top"
                    style={{
                      borderColor: "var(--border)",
                      width: "280px",
                      minWidth: "280px",
                      maxWidth: "280px",
                      borderLeft: `3px solid ${colorMap[line.commitHash] || "var(--border)"}`,
                    }}
                  >
                    {isNewGroup && (
                      <div className="flex items-center gap-2 py-0.5">
                        <button
                          onClick={() => onCommitClick?.(line.commitHash)}
                          className="hover:underline shrink-0"
                          style={{ color: "var(--accent)" }}
                          title={`View commit ${line.commitHash}`}
                        >
                          {line.shortHash}
                        </button>
                        <span
                          className="flex items-center gap-1 truncate"
                          style={{ color: "var(--muted)" }}
                          title={line.author}
                        >
                          <User size={10} />
                          {line.author}
                        </span>
                        <span
                          className="shrink-0"
                          style={{ color: "var(--muted)" }}
                          title={new Date(line.date).toLocaleString()}
                        >
                          {formatRelativeDate(line.date)}
                        </span>
                      </div>
                    )}
                  </td>

                  {/* Line number */}
                  <td
                    className="px-2 py-0 text-right select-none"
                    style={{ color: "var(--muted)", width: "1%", whiteSpace: "nowrap", opacity: 0.5 }}
                  >
                    {line.lineNumber}
                  </td>

                  {/* Code content */}
                  <td
                    className="px-3 py-0"
                    style={{ whiteSpace: "pre", color: "var(--foreground)" }}
                  >
                    {line.content}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function BlameSkeleton() {
  return (
    <div className="flex flex-col h-full">
      <div
        className="h-10 border-b animate-pulse"
        style={{ background: "var(--card)", borderColor: "var(--border)" }}
      />
      <div className="flex-1 p-4 space-y-1.5">
        {Array.from({ length: 25 }).map((_, i) => (
          <div key={i} className="flex gap-3">
            <div
              className="h-4 w-64 rounded animate-pulse"
              style={{ background: "var(--card)" }}
            />
            <div
              className="h-4 rounded animate-pulse flex-1"
              style={{ background: "var(--card)", width: `${Math.random() * 60 + 20}%` }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function buildColorMap(hashes: string[]): Record<string, string> {
  // Generate colors based on recency (first = most recent in blame output isn't guaranteed,
  // so we use a simple hash-based approach with a palette)
  const palette = [
    "rgba(88, 166, 255, 0.6)",
    "rgba(63, 185, 80, 0.6)",
    "rgba(210, 153, 34, 0.6)",
    "rgba(248, 81, 73, 0.5)",
    "rgba(163, 113, 247, 0.6)",
    "rgba(219, 171, 9, 0.5)",
    "rgba(57, 211, 183, 0.6)",
    "rgba(255, 123, 114, 0.5)",
    "rgba(121, 192, 255, 0.6)",
    "rgba(86, 211, 100, 0.5)",
  ];

  const map: Record<string, string> = {};
  hashes.forEach((hash, i) => {
    map[hash] = palette[i % palette.length];
  });
  return map;
}

function formatRelativeDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "today";
  if (diffDays === 1) return "yesterday";
  if (diffDays < 30) return `${diffDays}d ago`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)}mo ago`;
  return `${Math.floor(diffDays / 365)}y ago`;
}
