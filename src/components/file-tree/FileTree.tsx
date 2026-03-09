"use client";

import { useState, useEffect } from "react";
import {
  Folder,
  FolderOpen,
  ChevronRight,
  ChevronDown,
} from "lucide-react";
import type { TreeEntry } from "@/types/git";
import { FileIcon } from "@/components/shared/FileIcon";

interface FileTreeProps {
  repoId: string;
  branch: string;
  path?: string;
  basePath?: string;
  onFileSelect: (filePath: string) => void;
  onDirSelect: (dirPath: string) => void;
}

export function FileTree({
  repoId,
  branch,
  path = "",
  basePath,
  onFileSelect,
  onDirSelect,
}: FileTreeProps) {
  const [entries, setEntries] = useState<TreeEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({
          repo: repoId,
          branch,
          path: basePath || path,
        });
        const res = await fetch(`/api/tree?${params}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setEntries(data.entries || []);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load tree");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [repoId, branch, path, basePath]);

  if (loading) {
    return (
      <div className="space-y-1 p-2">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="h-7 rounded animate-pulse"
            style={{ background: "var(--card-hover)" }}
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 text-xs" style={{ color: "var(--danger)" }}>
        {error}
      </div>
    );
  }

  // Sort: directories first, then files, alphabetically
  const sorted = [...entries].sort((a, b) => {
    if (a.type !== b.type) return a.type === "tree" ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  return (
    <div className="text-sm">
      {sorted.map((entry) => (
        <FileTreeItem
          key={entry.path}
          entry={entry}
          repoId={repoId}
          branch={branch}
          onFileSelect={onFileSelect}
          onDirSelect={onDirSelect}
        />
      ))}
    </div>
  );
}

// --- FileTreeItem ---

interface FileTreeItemProps {
  entry: TreeEntry;
  repoId: string;
  branch: string;
  depth?: number;
  onFileSelect: (filePath: string) => void;
  onDirSelect: (dirPath: string) => void;
}

function FileTreeItem({
  entry,
  repoId,
  branch,
  depth = 0,
  onFileSelect,
  onDirSelect,
}: FileTreeItemProps) {
  const [expanded, setExpanded] = useState(false);
  const [children, setChildren] = useState<TreeEntry[]>([]);
  const [loading, setLoading] = useState(false);

  const isDir = entry.type === "tree";

  const handleClick = async () => {
    if (isDir) {
      if (!expanded && children.length === 0) {
        setLoading(true);
        try {
          const params = new URLSearchParams({
            repo: repoId,
            branch,
            path: entry.path,
          });
          const res = await fetch(`/api/tree?${params}`);
          const data = await res.json();
          setChildren(data.entries || []);
        } catch {
          // ignore
        } finally {
          setLoading(false);
        }
      }
      setExpanded(!expanded);
      onDirSelect(entry.path);
    } else {
      onFileSelect(entry.path);
    }
  };

  const sortedChildren = [...children].sort((a, b) => {
    if (a.type !== b.type) return a.type === "tree" ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  const icon = isDir ? (
    expanded ? (
      <FolderOpen size={16} style={{ color: "var(--accent)" }} />
    ) : (
      <Folder size={16} style={{ color: "var(--accent)" }} />
    )
  ) : (
    <FileIcon name={entry.name} size={16} />
  );

  return (
    <div>
      <button
        onClick={handleClick}
        className="flex items-center gap-1.5 w-full px-2 py-1 hover:bg-[var(--card-hover)] transition-colors text-left"
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
      >
        {isDir && (
          <span className="w-4 flex-shrink-0">
            {loading ? (
              <span className="inline-block w-3 h-3 border border-t-transparent rounded-full animate-spin" style={{ borderColor: "var(--muted)", borderTopColor: "transparent" }} />
            ) : expanded ? (
              <ChevronDown size={14} style={{ color: "var(--muted)" }} />
            ) : (
              <ChevronRight size={14} style={{ color: "var(--muted)" }} />
            )}
          </span>
        )}
        {!isDir && <span className="w-4 flex-shrink-0" />}
        {icon}
        <span className="truncate text-xs">{entry.name}</span>
        {!isDir && entry.size > 0 && (
          <span
            className="ml-auto text-[10px] flex-shrink-0"
            style={{ color: "var(--muted)" }}
          >
            {formatSize(entry.size)}
          </span>
        )}
      </button>

      {expanded &&
        sortedChildren.map((child) => (
          <FileTreeItem
            key={child.path}
            entry={child}
            repoId={repoId}
            branch={branch}
            depth={depth + 1}
            onFileSelect={onFileSelect}
            onDirSelect={onDirSelect}
          />
        ))}
    </div>
  );
}


function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
