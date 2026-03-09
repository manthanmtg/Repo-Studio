"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Repository, RepoTab } from "@/types/repo";

interface RepoState {
  repos: Repository[];
  openTabs: RepoTab[];
  activeTabIndex: number;

  setRepos: (repos: Repository[]) => void;
  addRepo: (repo: Repository) => void;
  removeRepo: (repoId: string) => void;

  openTab: (repo: Repository) => void;
  closeTab: (index: number) => void;
  setActiveTab: (index: number) => void;
  updateTab: (index: number, updates: Partial<RepoTab>) => void;
}

export const useRepoStore = create<RepoState>()(
  persist(
    (set, get) => ({
      repos: [],
      openTabs: [],
      activeTabIndex: -1,

      setRepos: (repos) => set({ repos }),

      addRepo: (repo) =>
        set((state) => {
          if (state.repos.find((r) => r.id === repo.id)) return state;
          return { repos: [...state.repos, repo] };
        }),

      removeRepo: (repoId) =>
        set((state) => ({
          repos: state.repos.filter((r) => r.id !== repoId),
          openTabs: state.openTabs.filter((t) => t.repoId !== repoId),
          activeTabIndex: Math.min(
            state.activeTabIndex,
            state.openTabs.filter((t) => t.repoId !== repoId).length - 1
          ),
        })),

      openTab: (repo) =>
        set((state) => {
          const existingIndex = state.openTabs.findIndex(
            (t) => t.repoId === repo.id
          );
          if (existingIndex >= 0) {
            return { activeTabIndex: existingIndex };
          }
          const newTab: RepoTab = {
            repoId: repo.id,
            repoName: repo.name,
            branch: repo.defaultBranch,
            activeFile: null,
            lastRoute: `/repo/${repo.id}`,
          };
          return {
            openTabs: [...state.openTabs, newTab],
            activeTabIndex: state.openTabs.length,
          };
        }),

      closeTab: (index) =>
        set((state) => {
          const newTabs = state.openTabs.filter((_, i) => i !== index);
          let newActive = state.activeTabIndex;
          if (index <= state.activeTabIndex) {
            newActive = Math.max(0, state.activeTabIndex - 1);
          }
          if (newTabs.length === 0) newActive = -1;
          return { openTabs: newTabs, activeTabIndex: newActive };
        }),

      setActiveTab: (index) => set({ activeTabIndex: index }),

      updateTab: (index, updates) =>
        set((state) => {
          const newTabs = [...state.openTabs];
          if (newTabs[index]) {
            newTabs[index] = { ...newTabs[index], ...updates };
          }
          return { openTabs: newTabs };
        }),
    }),
    {
      name: "repostudio-ui-state",
      partialize: (state) => ({
        openTabs: state.openTabs,
        activeTabIndex: state.activeTabIndex,
      }),
    }
  )
);
