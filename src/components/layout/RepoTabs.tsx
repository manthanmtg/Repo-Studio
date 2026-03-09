"use client";

import { X, Plus } from "lucide-react";
import { useRepoStore } from "@/store/repo-store";
import { useRouter } from "next/navigation";

interface RepoTabsProps {
  onAddRepo: () => void;
}

export function RepoTabs({ onAddRepo }: RepoTabsProps) {
  const { openTabs, activeTabIndex, setActiveTab, closeTab } = useRepoStore();
  const router = useRouter();

  if (openTabs.length === 0) return null;

  return (
    <div
      className="flex items-center border-b overflow-x-auto"
      style={{
        height: "var(--tabs-height)",
        background: "var(--background)",
        borderColor: "var(--border)",
      }}
    >
      {openTabs.map((tab, index) => (
        <button
          key={tab.repoId}
          onClick={() => {
            setActiveTab(index);
            router.push(tab.lastRoute);
          }}
          className="group flex items-center gap-2 px-4 py-0 h-full text-xs border-r relative transition-colors whitespace-nowrap"
          style={{
            borderColor: "var(--border)",
            background:
              index === activeTabIndex ? "var(--card)" : "transparent",
            color:
              index === activeTabIndex
                ? "var(--foreground)"
                : "var(--muted)",
          }}
        >
          {index === activeTabIndex && (
            <div
              className="absolute top-0 left-0 right-0 h-0.5"
              style={{ background: "var(--accent)" }}
            />
          )}
          <span>{tab.repoName}</span>
          <span
            onClick={(e) => {
              e.stopPropagation();
              closeTab(index);
            }}
            className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-[var(--border)] transition-opacity"
          >
            <X size={12} />
          </span>
        </button>
      ))}
      <button
        onClick={onAddRepo}
        className="flex items-center justify-center px-3 h-full transition-colors hover:bg-[var(--card-hover)]"
        style={{ color: "var(--muted)" }}
        title="Open Repository"
      >
        <Plus size={14} />
      </button>
    </div>
  );
}
