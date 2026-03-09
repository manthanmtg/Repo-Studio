"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { TopNav } from "@/components/layout/TopNav";
import { RepoTabs } from "@/components/layout/RepoTabs";
import { Sidebar } from "@/components/layout/Sidebar";
import { StatusBar } from "@/components/layout/StatusBar";
import { AddRepoModal } from "@/components/shared/AddRepoModal";
import { SettingsModal } from "@/components/shared/SettingsModal";
import { CommandPalette } from "@/components/shared/CommandPalette";
import { useRepoStore } from "@/store/repo-store";
import { useUIStore } from "@/store/ui-store";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { ErrorBoundary } from "@/components/shared/ErrorBoundary";
import type { SidebarSection } from "@/types/ui";
import type { Repository } from "@/types/repo";

export default function RepoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const params = useParams();
  const router = useRouter();
  const repoId = params.repoId as string;

  const { openTabs, activeTabIndex, addRepo: addStoreRepo, updateTab } = useRepoStore();
  const sidebarCollapsed = useUIStore((s) => s.sidebarCollapsed);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [currentRepo, setCurrentRepo] = useState<Repository | null>(null);

  const activeTab = openTabs[activeTabIndex];
  const branch = activeTab?.branch || "main";

  useKeyboardShortcuts({ repoId, branch });

  useEffect(() => {
    async function loadRepo() {
      try {
        const res = await fetch("/api/repos");
        const data = await res.json();
        const repo = data.repos?.find(
          (r: Repository) => r.id === repoId
        );
        if (repo) setCurrentRepo(repo);
      } catch {
        // ignore
      }
    }
    loadRepo();
  }, [repoId]);

  const handleSidebarNavigate = useCallback(
    (section: SidebarSection) => {
      const routes: Record<SidebarSection, string> = {
        files: `/repo/${repoId}`,
        commits: `/repo/${repoId}/commits/${branch}`,
        branches: `/repo/${repoId}/branches`,
        tags: `/repo/${repoId}/tags`,
        search: `/repo/${repoId}/search`,
        insights: `/repo/${repoId}/insights`,
      };
      router.push(routes[section]);
    },
    [repoId, branch, router]
  );

  const handleBranchChange = useCallback(
    (newBranch: string) => {
      if (activeTabIndex >= 0) {
        updateTab(activeTabIndex, { branch: newBranch });
      }
      // Re-navigate to current section with new branch
      router.push(`/repo/${repoId}`);
    },
    [activeTabIndex, updateTab, repoId, router]
  );

  const handleAddRepo = async (path: string) => {
    const res = await fetch("/api/repos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    addStoreRepo(data.repo);
  };

  return (
    <div className="flex flex-col h-screen">
      <TopNav onAddRepo={() => setAddModalOpen(true)} />
      <RepoTabs onAddRepo={() => setAddModalOpen(true)} />

      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          onNavigate={handleSidebarNavigate}
          repoId={repoId}
          currentBranch={branch}
          onBranchChange={handleBranchChange}
        />
        <main
          className="flex-1 overflow-auto"
          style={{
            background: "var(--background)",
          }}
        >
          <ErrorBoundary>{children}</ErrorBoundary>
        </main>
      </div>

      <StatusBar branch={branch} repoPath={currentRepo?.path} />

      <AddRepoModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onAdd={handleAddRepo}
      />

      <SettingsModal />
      <CommandPalette currentRepoId={repoId} currentBranch={branch} />
    </div>
  );
}
