"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useState, useEffect } from "react";
import {
  GitCompareArrows,
  GitBranch,
  Plus,
  Minus,
  FileText,
  Loader2,
  ArrowLeft,
} from "lucide-react";
import { CompareViewSkeleton } from "@/components/shared/Skeletons";
import { InlineError } from "@/components/shared/ErrorBoundary";

interface CompareFile {
  path: string;
  status: string;
  additions: number;
  deletions: number;
}

interface CompareResult {
  files: CompareFile[];
  stats: {
    additions: number;
    deletions: number;
    filesChanged: number;
  };
}

export default function ComparePage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const repoId = params.repoId as string;
  const base = searchParams.get("base") || "main";
  const head = searchParams.get("head") || "";

  const [result, setResult] = useState<CompareResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!head) {
      setLoading(false);
      return;
    }

    async function load() {
      setLoading(true);
      setError("");
      try {
        const p = new URLSearchParams({ repo: repoId, base, head });
        const res = await fetch(`/api/diff/compare?${p}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setResult(data);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to compare");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [repoId, base, head]);

  if (!head) {
    return (
      <div className="p-6">
        <p className="text-sm" style={{ color: "var(--muted)" }}>
          Missing head branch parameter.
        </p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={() => router.push(`/repo/${repoId}/branches`)}
          className="p-1.5 rounded-md hover:bg-[var(--card-hover)] transition-colors"
          style={{ color: "var(--muted)" }}
        >
          <ArrowLeft size={16} />
        </button>
        <GitCompareArrows size={20} style={{ color: "var(--accent)" }} />
        <h2 className="text-lg font-semibold">Compare</h2>
      </div>

      {/* Branch indicators */}
      <div
        className="flex items-center gap-3 p-4 rounded-lg mb-6"
        style={{
          background: "var(--card)",
          border: "1px solid var(--border)",
        }}
      >
        <div className="flex items-center gap-2">
          <GitBranch size={14} style={{ color: "var(--accent)" }} />
          <span
            className="text-xs font-medium px-2 py-1 rounded"
            style={{
              background: "var(--background)",
              border: "1px solid var(--border)",
            }}
          >
            {base}
          </span>
        </div>
        <span style={{ color: "var(--muted)" }}>→</span>
        <div className="flex items-center gap-2">
          <GitBranch size={14} style={{ color: "var(--success)" }} />
          <span
            className="text-xs font-medium px-2 py-1 rounded"
            style={{
              background: "var(--background)",
              border: "1px solid var(--border)",
            }}
          >
            {head}
          </span>
        </div>
      </div>

      {loading && <CompareViewSkeleton />}

      {error && <InlineError message={error} onRetry={() => window.location.reload()} />}

      {result && (
        <>
          {/* Stats */}
          <div className="flex items-center gap-4 mb-4">
            <span className="text-sm font-semibold">
              {result.stats.filesChanged} file
              {result.stats.filesChanged !== 1 ? "s" : ""} changed
            </span>
            <span className="text-xs" style={{ color: "var(--success)" }}>
              +{result.stats.additions}
            </span>
            <span className="text-xs" style={{ color: "var(--danger)" }}>
              -{result.stats.deletions}
            </span>
          </div>

          {result.files.length === 0 ? (
            <div
              className="text-center py-12 rounded-lg"
              style={{
                background: "var(--card)",
                border: "1px dashed var(--border)",
              }}
            >
              <p className="text-sm" style={{ color: "var(--muted)" }}>
                No differences between {base} and {head}
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {result.files.map((file) => (
                <div
                  key={file.path}
                  className="flex items-center gap-3 p-3 rounded-lg transition-colors hover:bg-[var(--card-hover)]"
                  style={{ border: "1px solid var(--border)" }}
                >
                  <FileText
                    size={14}
                    style={{ color: statusColor(file.status) }}
                  />
                  <span className="text-sm flex-1 truncate">{file.path}</span>
                  <span
                    className="text-xs px-1.5 py-0.5 rounded uppercase font-medium"
                    style={{
                      background: statusBg(file.status),
                      color: statusColor(file.status),
                    }}
                  >
                    {file.status}
                  </span>
                  <div className="flex items-center gap-2 text-xs">
                    {file.additions > 0 && (
                      <span
                        className="flex items-center gap-0.5"
                        style={{ color: "var(--success)" }}
                      >
                        <Plus size={11} />
                        {file.additions}
                      </span>
                    )}
                    {file.deletions > 0 && (
                      <span
                        className="flex items-center gap-0.5"
                        style={{ color: "var(--danger)" }}
                      >
                        <Minus size={11} />
                        {file.deletions}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function statusColor(status: string): string {
  switch (status) {
    case "added":
      return "var(--success)";
    case "deleted":
      return "var(--danger)";
    case "renamed":
      return "var(--warning)";
    default:
      return "var(--accent)";
  }
}

function statusBg(status: string): string {
  switch (status) {
    case "added":
      return "rgba(63, 185, 80, 0.1)";
    case "deleted":
      return "rgba(248, 81, 73, 0.1)";
    case "renamed":
      return "rgba(210, 153, 34, 0.1)";
    default:
      return "rgba(88, 166, 255, 0.1)";
  }
}
