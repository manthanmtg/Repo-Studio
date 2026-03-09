"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BlameViewer } from "@/components/code-viewer/BlameViewer";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import type { Repository } from "@/types/repo";

export default function BlamePage() {
  const params = useParams();
  const router = useRouter();
  const repoId = params.repoId as string;
  const branch = params.branch as string;
  const pathSegments = params.path as string[];
  const filePath = pathSegments.join("/");
  const [repo, setRepo] = useState<Repository | null>(null);

  useEffect(() => {
    async function load() {
      const res = await fetch("/api/repos");
      const data = await res.json();
      const found = data.repos?.find((r: Repository) => r.id === repoId);
      if (found) setRepo(found);
    }
    load();
  }, [repoId]);

  const handleBreadcrumbNavigate = (path: string) => {
    if (!path) {
      router.push(`/repo/${repoId}`);
    } else {
      router.push(`/repo/${repoId}/tree/${branch}/${path}`);
    }
  };

  return (
    <div className="h-full flex flex-col">
      <div
        className="px-4 py-3 border-b flex items-center justify-between"
        style={{ borderColor: "var(--border)" }}
      >
        <Breadcrumb
          repoName={repo?.name || repoId}
          filePath={filePath}
          onNavigate={handleBreadcrumbNavigate}
        />
        <button
          onClick={() =>
            router.push(`/repo/${repoId}/blob/${branch}/${filePath}`)
          }
          className="text-xs px-3 py-1.5 rounded-md transition-colors hover:bg-[var(--card-hover)]"
          style={{ color: "var(--accent)" }}
        >
          Normal View
        </button>
      </div>
      <div className="flex-1 min-h-0">
        <BlameViewer
          repoId={repoId}
          branch={branch}
          filePath={filePath}
          onCommitClick={(hash) =>
            router.push(`/repo/${repoId}/commit/${hash}`)
          }
        />
      </div>
    </div>
  );
}
