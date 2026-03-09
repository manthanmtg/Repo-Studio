"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useState, useEffect, useCallback, useRef } from "react";
import {
  GitCommitHorizontal,
  ChevronRight,
  Loader2,
  User,
} from "lucide-react";
import { useVirtualizer } from "@tanstack/react-virtual";
import type { Commit } from "@/types/git";
import { CommitListSkeleton } from "@/components/shared/Skeletons";
import { InlineError } from "@/components/shared/ErrorBoundary";

const ROW_HEIGHT = 64;

export default function CommitsPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const repoId = params.repoId as string;
  const branch = params.branch as string;
  const filePath = searchParams.get("path") || undefined;

  const [commits, setCommits] = useState<Commit[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState("");
  const parentRef = useRef<HTMLDivElement>(null);

  const loadCommits = useCallback(
    async (pageNum: number, append = false) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError("");

      try {
        const p = new URLSearchParams({
          repo: repoId,
          branch,
          page: String(pageNum),
        });
        if (filePath) p.set("path", filePath);

        const res = await fetch(`/api/commits?${p}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);

        if (append) {
          setCommits((prev) => [...prev, ...data.commits]);
        } else {
          setCommits(data.commits);
        }
        setHasMore(data.hasMore);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load commits");
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [repoId, branch, filePath]
  );

  useEffect(() => {
    loadCommits(1);
  }, [loadCommits]);

  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    loadCommits(nextPage, true);
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return "today";
    if (diffDays === 1) return "yesterday";
    if (diffDays < 30) return `${diffDays} days ago`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
    return `${Math.floor(diffDays / 365)} years ago`;
  };

  // Total items = commits + optional "load more" row
  const itemCount = commits.length + (hasMore ? 1 : 0);

  const virtualizer = useVirtualizer({
    count: itemCount,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 10,
  });

  if (loading) return <CommitListSkeleton />;

  if (error) {
    return (
      <div className="p-6">
        <InlineError message={error} onRetry={() => loadCommits(1)} />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl h-full flex flex-col">
      <div className="flex items-center gap-2 mb-6 shrink-0">
        <GitCommitHorizontal size={20} style={{ color: "var(--accent)" }} />
        <h2 className="text-lg font-semibold">Commits</h2>
        <span className="text-xs" style={{ color: "var(--muted)" }}>
          on {branch}
        </span>
        {filePath && (
          <span
            className="text-xs px-2 py-0.5 rounded"
            style={{ background: "var(--card)", color: "var(--muted)" }}
          >
            {filePath}
          </span>
        )}
        <span className="text-xs ml-auto" style={{ color: "var(--muted)" }}>
          {commits.length} loaded
        </span>
      </div>

      {commits.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-sm" style={{ color: "var(--muted)" }}>
            No commits found.
          </p>
        </div>
      ) : (
        <div ref={parentRef} className="flex-1 min-h-0 overflow-auto">
          <div
            style={{
              height: virtualizer.getTotalSize(),
              width: "100%",
              position: "relative",
            }}
          >
            {virtualizer.getVirtualItems().map((virtualRow) => {
              const index = virtualRow.index;

              if (index === commits.length) {
                // Load more row
                return (
                  <div
                    key="load-more"
                    className="absolute left-0 w-full flex items-center justify-center"
                    style={{
                      top: virtualRow.start,
                      height: virtualRow.size,
                    }}
                  >
                    <button
                      onClick={handleLoadMore}
                      disabled={loadingMore}
                      className="px-4 py-2 rounded-md text-sm transition-colors"
                      style={{
                        background: "var(--card)",
                        border: "1px solid var(--border)",
                        color: "var(--foreground)",
                      }}
                    >
                      {loadingMore ? (
                        <Loader2 size={14} className="inline animate-spin mr-2" />
                      ) : null}
                      Load more
                    </button>
                  </div>
                );
              }

              const commit = commits[index];
              return (
                <div
                  key={commit.hash}
                  className="absolute left-0 w-full"
                  style={{
                    top: virtualRow.start,
                    height: virtualRow.size,
                    paddingBottom: 4,
                  }}
                >
                  <button
                    onClick={() =>
                      router.push(`/repo/${repoId}/commit/${commit.hash}`)
                    }
                    className="flex items-center gap-3 w-full h-full px-3 rounded-lg text-left transition-colors hover:bg-[var(--card-hover)]"
                    style={{ border: "1px solid var(--border)" }}
                  >
                    <GitCommitHorizontal
                      size={16}
                      className="flex-shrink-0"
                      style={{ color: "var(--accent)" }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm truncate">{commit.message}</p>
                      <div
                        className="flex items-center gap-2 mt-1 text-xs"
                        style={{ color: "var(--muted)" }}
                      >
                        <span className="flex items-center gap-1">
                          <User size={11} />
                          {commit.author}
                        </span>
                        <span>{formatDate(commit.date)}</span>
                      </div>
                    </div>
                    <code
                      className="text-xs px-2 py-1 rounded flex-shrink-0"
                      style={{
                        background: "var(--background)",
                        color: "var(--accent)",
                      }}
                    >
                      {commit.shortHash}
                    </code>
                    <ChevronRight
                      size={14}
                      className="flex-shrink-0"
                      style={{ color: "var(--muted)" }}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
