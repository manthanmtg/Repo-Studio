"use client";

import { GitBranch } from "lucide-react";

interface StatusBarProps {
  branch?: string;
  repoPath?: string;
}

export function StatusBar({ branch, repoPath }: StatusBarProps) {
  return (
    <footer
      className="flex items-center justify-between px-3 text-[11px] select-none"
      style={{
        height: "var(--statusbar-height)",
        background: "var(--card)",
        borderTop: "1px solid var(--border)",
        color: "var(--muted)",
      }}
    >
      <div className="flex items-center gap-3">
        {branch && (
          <span className="flex items-center gap-1">
            <GitBranch size={12} />
            {branch}
          </span>
        )}
        {repoPath && (
          <span className="truncate max-w-[300px]" title={repoPath}>
            {repoPath}
          </span>
        )}
      </div>
      <div className="flex items-center gap-3">
        <span>RepoStudio v1.0</span>
      </div>
    </footer>
  );
}
