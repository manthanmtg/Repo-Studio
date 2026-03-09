"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { GitBranch, FolderOpen, Trash2, ArrowRight } from "lucide-react";
import { TopNav } from "@/components/layout/TopNav";
import { StatusBar } from "@/components/layout/StatusBar";
import { AddRepoModal } from "@/components/shared/AddRepoModal";
import { SettingsModal } from "@/components/shared/SettingsModal";
import { CommandPalette } from "@/components/shared/CommandPalette";
import { useRepoStore } from "@/store/repo-store";
import {
  getRepos,
  addRepoFromHandle,
  removeRepo as removeRepoFromRegistry,
  reactivateAllRepos,
} from "@/lib/client-repo-registry";
import type { Repository } from "@/types/repo";

export default function HomePage() {
  const [repos, setRepos] = useState<Repository[]>([]);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const { setRepos: setStoreRepos, openTab, addRepo: addStoreRepo } = useRepoStore();

  const fetchRepos = useCallback(async () => {
    try {
      // Try to reactivate persisted handles (may prompt for permission)
      await reactivateAllRepos();
      const allRepos = getRepos();
      setRepos(allRepos);
      setStoreRepos(allRepos);
    } catch (err) {
      console.error("Failed to fetch repos:", err);
    } finally {
      setLoading(false);
    }
  }, [setStoreRepos]);

  useEffect(() => {
    fetchRepos();
  }, [fetchRepos]);

  const handleAddRepo = async (handle: FileSystemDirectoryHandle) => {
    console.log("[RepoStudio] handleAddRepo called with:", handle.name);
    const repo = await addRepoFromHandle(handle);
    console.log("[RepoStudio] addRepoFromHandle returned:", repo);
    addStoreRepo(repo);
    const allRepos = getRepos();
    console.log("[RepoStudio] getRepos() after add:", allRepos);
    setRepos(allRepos);
  };

  const handleRemoveRepo = async (repoId: string) => {
    await removeRepoFromRegistry(repoId);
    const updated = getRepos();
    setRepos(updated);
    setStoreRepos(updated);
  };

  const handleOpenRepo = (repo: Repository) => {
    openTab(repo);
    router.push(`/repo/${repo.id}`);
  };

  return (
    <div className="flex flex-col h-screen">
      <TopNav onAddRepo={() => setAddModalOpen(true)} />

      <main className="flex-1 overflow-auto">
        <div className="max-w-3xl mx-auto py-16 px-6">
          <div className="flex items-center gap-3 mb-2">
            <GitBranch size={32} style={{ color: "var(--accent)" }} />
            <h1 className="text-2xl font-bold">RepoStudio</h1>
          </div>
          <p className="text-sm mb-10" style={{ color: "var(--muted)" }}>
            A GitHub-style explorer for your local Git repositories.
          </p>

          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold">Repositories</h2>
            <button
              onClick={() => setAddModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors"
              style={{ background: "var(--accent)", color: "#fff" }}
            >
              <FolderOpen size={13} />
              Add Repository
            </button>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-16 rounded-lg animate-pulse"
                  style={{ background: "var(--card)" }}
                />
              ))}
            </div>
          ) : repos.length === 0 ? (
            <div
              className="text-center py-16 rounded-lg"
              style={{
                background: "var(--card)",
                border: "1px dashed var(--border)",
              }}
            >
              <FolderOpen
                size={40}
                className="mx-auto mb-3"
                style={{ color: "var(--muted)" }}
              />
              <p className="text-sm" style={{ color: "var(--muted)" }}>
                No repositories added yet.
              </p>
              <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>
                Click &quot;Add Repository&quot; to get started.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {repos.map((repo) => (
                <div
                  key={repo.id}
                  className="group flex items-center justify-between p-4 rounded-lg transition-colors cursor-pointer"
                  style={{
                    background: "var(--card)",
                    border: "1px solid var(--border)",
                  }}
                  onClick={() => handleOpenRepo(repo)}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background = "var(--card-hover)")
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.background = "var(--card)")
                  }
                >
                  <div className="flex items-center gap-3">
                    <GitBranch
                      size={18}
                      style={{ color: "var(--accent)" }}
                    />
                    <div>
                      <p className="text-sm font-medium">{repo.name}</p>
                      <p
                        className="text-xs mt-0.5"
                        style={{ color: "var(--muted)" }}
                      >
                        {repo.path}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className="text-xs px-2 py-0.5 rounded-full"
                      style={{
                        background: "var(--background)",
                        color: "var(--muted)",
                      }}
                    >
                      {repo.defaultBranch}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveRepo(repo.id);
                      }}
                      className="p-1.5 rounded opacity-0 group-hover:opacity-100 transition-all hover:bg-[var(--background)]"
                      style={{ color: "var(--danger)" }}
                      title="Remove repository"
                    >
                      <Trash2 size={14} />
                    </button>
                    <ArrowRight
                      size={16}
                      className="opacity-0 group-hover:opacity-100 transition-opacity"
                      style={{ color: "var(--muted)" }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      <StatusBar />

      <AddRepoModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onAdd={handleAddRepo}
      />

      <SettingsModal />
      <CommandPalette />
    </div>
  );
}
