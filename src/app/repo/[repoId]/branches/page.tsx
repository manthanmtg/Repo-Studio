"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { GitBranch, ChevronRight, Check, GitCompareArrows } from "lucide-react";
import type { Branch } from "@/types/git";
import { useRepoStore } from "@/store/repo-store";
import { BranchListSkeleton } from "@/components/shared/Skeletons";
import { InlineError } from "@/components/shared/ErrorBoundary";

export default function BranchesPage() {
  const params = useParams();
  const router = useRouter();
  const repoId = params.repoId as string;

  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { openTabs, activeTabIndex } = useRepoStore();
  const currentBranch = openTabs[activeTabIndex]?.branch || "main";

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await fetch(`/api/branches?repo=${repoId}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setBranches(data.branches || []);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load branches");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [repoId]);

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.floor(
      (now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diffDays === 0) return "today";
    if (diffDays === 1) return "yesterday";
    if (diffDays < 30) return `${diffDays} days ago`;
    return `${Math.floor(diffDays / 30)} months ago`;
  };

  if (loading) return <BranchListSkeleton />;

  if (error) {
    return (
      <div className="p-6">
        <InlineError message={error} onRetry={() => window.location.reload()} />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl">
      <div className="flex items-center gap-2 mb-6">
        <GitBranch size={20} style={{ color: "var(--accent)" }} />
        <h2 className="text-lg font-semibold">Branches</h2>
        <span className="text-xs" style={{ color: "var(--muted)" }}>
          {branches.length} branch{branches.length !== 1 ? "es" : ""}
        </span>
      </div>

      <div className="space-y-1">
        {branches.map((branch) => (
          <button
            key={branch.name}
            onClick={() =>
              router.push(`/repo/${repoId}/commits/${branch.name}`)
            }
            className="flex items-center gap-3 w-full p-3 rounded-lg text-left transition-colors hover:bg-[var(--card-hover)]"
            style={{ border: "1px solid var(--border)" }}
          >
            <GitBranch
              size={16}
              className="flex-shrink-0"
              style={{
                color: branch.isCurrent
                  ? "var(--success)"
                  : "var(--accent)",
              }}
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium">{branch.name}</p>
                {branch.isCurrent && (
                  <span
                    className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full"
                    style={{
                      background: "rgba(63, 185, 80, 0.1)",
                      color: "var(--success)",
                    }}
                  >
                    <Check size={10} />
                    current
                  </span>
                )}
              </div>
              <p
                className="text-xs mt-0.5 truncate"
                style={{ color: "var(--muted)" }}
              >
                {branch.lastCommitMessage}
              </p>
            </div>
            <span className="text-xs flex-shrink-0" style={{ color: "var(--muted)" }}>
              {formatDate(branch.lastCommitDate)}
            </span>
            {branch.name !== currentBranch && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  router.push(
                    `/repo/${repoId}/compare?base=${currentBranch}&head=${branch.name}`
                  );
                }}
                className="flex items-center gap-1 px-2 py-1 rounded text-[10px] font-medium transition-colors hover:bg-[var(--card-hover)] flex-shrink-0"
                style={{ color: "var(--accent)", border: "1px solid var(--border)" }}
                title={`Compare ${currentBranch} with ${branch.name}`}
              >
                <GitCompareArrows size={11} />
                Compare
              </button>
            )}
            <ChevronRight
              size={14}
              className="flex-shrink-0"
              style={{ color: "var(--muted)" }}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
