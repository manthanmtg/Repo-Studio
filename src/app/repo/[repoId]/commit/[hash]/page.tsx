"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import {
  GitCommitHorizontal,
  User,
  Clock,
  Plus,
  Minus,
  Copy,
  Check,
} from "lucide-react";
import type { CommitDetail } from "@/types/git";
import { DiffViewer } from "@/components/diff/DiffViewer";
import { CommitDetailSkeleton } from "@/components/shared/Skeletons";
import { InlineError } from "@/components/shared/ErrorBoundary";

export default function CommitDetailPage() {
  const params = useParams();
  const router = useRouter();
  const repoId = params.repoId as string;
  const hash = params.hash as string;

  const [commit, setCommit] = useState<CommitDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const p = new URLSearchParams({ repo: repoId, hash });
        const res = await fetch(`/api/commit?${p}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setCommit(data);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load commit");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [repoId, hash]);

  const handleCopyHash = async () => {
    if (commit) {
      await navigator.clipboard.writeText(commit.hash);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (loading) return <CommitDetailSkeleton />;

  if (error || !commit) {
    return (
      <div className="p-6">
        <InlineError message={error || "Commit not found"} onRetry={() => window.location.reload()} />
      </div>
    );
  }

  const totalAdditions = commit.files.reduce((s, f) => s + f.additions, 0);
  const totalDeletions = commit.files.reduce((s, f) => s + f.deletions, 0);

  return (
    <div className="p-6 max-w-4xl">
      {/* Commit Header */}
      <div
        className="rounded-lg p-5 mb-6"
        style={{
          background: "var(--card)",
          border: "1px solid var(--border)",
        }}
      >
        <h2 className="text-lg font-semibold mb-3">{commit.message}</h2>
        {commit.body && (
          <pre
            className="text-sm whitespace-pre-wrap mb-4"
            style={{ color: "var(--muted)" }}
          >
            {commit.body}
          </pre>
        )}

        <div
          className="flex flex-wrap items-center gap-4 text-xs"
          style={{ color: "var(--muted)" }}
        >
          <span className="flex items-center gap-1">
            <User size={12} />
            {commit.author} ({commit.email})
          </span>
          <span className="flex items-center gap-1">
            <Clock size={12} />
            {new Date(commit.date).toLocaleString()}
          </span>
          <span className="flex items-center gap-1">
            <GitCommitHorizontal size={12} />
            <code>{commit.shortHash}</code>
            <button onClick={handleCopyHash} className="ml-1">
              {copied ? <Check size={11} /> : <Copy size={11} />}
            </button>
          </span>
        </div>

        {commit.parents.length > 0 && (
          <div className="mt-3 flex items-center gap-2 text-xs" style={{ color: "var(--muted)" }}>
            <span>Parents:</span>
            {commit.parents.map((p) => (
              <button
                key={p}
                onClick={() => router.push(`/repo/${repoId}/commit/${p}`)}
                className="hover:underline"
                style={{ color: "var(--accent)" }}
              >
                <code>{p.substring(0, 7)}</code>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* File Changes */}
      <div className="flex items-center gap-3 mb-4">
        <h3 className="text-sm font-semibold">
          {commit.files.length} file{commit.files.length !== 1 ? "s" : ""}{" "}
          changed
        </h3>
        <span className="text-xs" style={{ color: "var(--success)" }}>
          +{totalAdditions}
        </span>
        <span className="text-xs" style={{ color: "var(--danger)" }}>
          -{totalDeletions}
        </span>
      </div>

      <div className="space-y-2">
        {commit.files.map((file) => (
          <DiffViewer
            key={file.path}
            repoId={repoId}
            hash={hash}
            filePath={file.path}
            status={file.status}
            additions={file.additions}
            deletions={file.deletions}
            defaultCollapsed={commit.files.length > 5}
          />
        ))}
      </div>
    </div>
  );
}

