"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FileTree } from "@/components/file-tree/FileTree";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { useRepoStore } from "@/store/repo-store";
import type { Repository } from "@/types/repo";

export default function RepoPage() {
  const params = useParams();
  const router = useRouter();
  const repoId = params.repoId as string;
  const { openTabs, activeTabIndex } = useRepoStore();
  const [repo, setRepo] = useState<Repository | null>(null);

  const activeTab = openTabs[activeTabIndex];
  const branch = activeTab?.branch || "main";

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

  const handleDirSelect = (_dirPath: string) => {
    // directories expand in-place in tree
  };

  const handleBreadcrumbNavigate = (_path: string) => {
    // navigate to tree root
    router.push(`/repo/${repoId}`);
  };

  return (
    <div className="h-full flex flex-col">
      <div
        className="px-4 py-3 border-b"
        style={{ borderColor: "var(--border)" }}
      >
        <Breadcrumb
          repoName={repo?.name || repoId}
          filePath=""
          onNavigate={handleBreadcrumbNavigate}
        />
      </div>
      <div className="flex-1 overflow-auto">
        <FileTree
          repoId={repoId}
          branch={branch}
          onFileSelect={handleFileSelect}
          onDirSelect={handleDirSelect}
        />
      </div>
    </div>
  );
}
