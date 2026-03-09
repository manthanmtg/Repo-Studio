"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FileTree } from "@/components/file-tree/FileTree";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import type { Repository } from "@/types/repo";

export default function TreePage() {
  const params = useParams();
  const router = useRouter();
  const repoId = params.repoId as string;
  const branch = params.branch as string;
  const pathSegments = params.path as string[];
  const treePath = pathSegments.join("/");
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

  const handleFileSelect = (filePath: string) => {
    router.push(`/repo/${repoId}/blob/${branch}/${filePath}`);
  };

  const handleDirSelect = (dirPath: string) => {
    router.push(`/repo/${repoId}/tree/${branch}/${dirPath}`);
  };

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
          filePath={treePath}
          onNavigate={handleBreadcrumbNavigate}
        />
      </div>
      <div className="flex-1 overflow-auto">
        <FileTree
          repoId={repoId}
          branch={branch}
          basePath={treePath}
          onFileSelect={handleFileSelect}
          onDirSelect={handleDirSelect}
        />
      </div>
    </div>
  );
}
