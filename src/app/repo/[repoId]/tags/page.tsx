"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { Tag as TagIcon, ChevronRight } from "lucide-react";
import type { Tag } from "@/types/git";
import { TagListSkeleton } from "@/components/shared/Skeletons";
import { InlineError } from "@/components/shared/ErrorBoundary";

export default function TagsPage() {
  const params = useParams();
  const router = useRouter();
  const repoId = params.repoId as string;

  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await fetch(`/api/tags?repo=${repoId}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setTags(data.tags || []);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load tags");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [repoId]);

  if (loading) return <TagListSkeleton />;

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
        <TagIcon size={20} style={{ color: "var(--warning)" }} />
        <h2 className="text-lg font-semibold">Tags</h2>
        <span className="text-xs" style={{ color: "var(--muted)" }}>
          {tags.length} tag{tags.length !== 1 ? "s" : ""}
        </span>
      </div>

      {tags.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-sm" style={{ color: "var(--muted)" }}>
            No tags found.
          </p>
        </div>
      ) : (
        <div className="space-y-1">
          {tags.map((tag) => (
            <button
              key={tag.name}
              onClick={() =>
                router.push(`/repo/${repoId}/commit/${tag.hash}`)
              }
              className="flex items-center gap-3 w-full p-3 rounded-lg text-left transition-colors hover:bg-[var(--card-hover)]"
              style={{ border: "1px solid var(--border)" }}
            >
              <TagIcon
                size={16}
                className="flex-shrink-0"
                style={{ color: "var(--warning)" }}
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">{tag.name}</p>
                {tag.message && (
                  <p
                    className="text-xs mt-0.5 truncate"
                    style={{ color: "var(--muted)" }}
                  >
                    {tag.message}
                  </p>
                )}
              </div>
              <code
                className="text-xs px-2 py-1 rounded flex-shrink-0"
                style={{
                  background: "var(--background)",
                  color: "var(--accent)",
                }}
              >
                {tag.hash}
              </code>
              <ChevronRight
                size={14}
                className="flex-shrink-0"
                style={{ color: "var(--muted)" }}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
