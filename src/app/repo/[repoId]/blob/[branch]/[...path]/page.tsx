"use client";

import { useParams, useRouter } from "next/navigation";
import { CodeViewer } from "@/components/code-viewer/CodeViewer";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { useRepoStore } from "@/store/repo-store";
import { useEffect, useState } from "react";
import type { Repository } from "@/types/repo";

export default function BlobPage() {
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
        className="px-4 py-3 border-b"
        style={{ borderColor: "var(--border)" }}
      >
        <Breadcrumb
          repoName={repo?.name || repoId}
          filePath={filePath}
          onNavigate={handleBreadcrumbNavigate}
        />
      </div>
      <div className="flex-1 min-h-0">
        <CodeViewer
          repoId={repoId}
          branch={branch}
          filePath={filePath}
          onBlame={() =>
            router.push(`/repo/${repoId}/blame/${branch}/${filePath}`)
          }
          onHistory={() =>
            router.push(`/repo/${repoId}/commits/${branch}?path=${filePath}`)
          }
        />
      </div>
    </div>
  );
}
