"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Files,
  GitCommitHorizontal,
  GitBranch,
  Tag,
  Search,
  BarChart3,
  PanelLeftClose,
  PanelLeft,
  Loader2,
} from "lucide-react";
import { useUIStore } from "@/store/ui-store";
import type { SidebarSection } from "@/types/ui";
import { BranchSwitcher } from "./BranchSwitcher";
import { FileIcon } from "@/components/shared/FileIcon";

interface SidebarItem {
  id: SidebarSection;
  label: string;
  icon: React.ReactNode;
}

const SIDEBAR_ITEMS: SidebarItem[] = [
  { id: "files", label: "Files", icon: <Files size={18} /> },
  {
    id: "commits",
    label: "Commits",
    icon: <GitCommitHorizontal size={18} />,
  },
  { id: "branches", label: "Branches", icon: <GitBranch size={18} /> },
  { id: "tags", label: "Tags", icon: <Tag size={18} /> },
  { id: "search", label: "Search", icon: <Search size={18} /> },
  { id: "insights", label: "Insights", icon: <BarChart3 size={18} /> },
];

interface FileSearchResult {
  path: string;
  score: number;
}

interface SidebarProps {
  onNavigate: (section: SidebarSection) => void;
  repoId?: string;
  currentBranch?: string;
  onBranchChange?: (branch: string) => void;
}

export function Sidebar({ onNavigate, repoId, currentBranch, onBranchChange }: SidebarProps) {
  const router = useRouter();
  const { sidebarSection, sidebarCollapsed, setSidebarSection, toggleSidebar } =
    useUIStore();

  const [fileQuery, setFileQuery] = useState("");
  const [fileResults, setFileResults] = useState<FileSearchResult[]>([]);
  const [fileLoading, setFileLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleClick = (section: SidebarSection) => {
    setSidebarSection(section);
    onNavigate(section);
  };

  const doFileSearch = useCallback(
    async (q: string) => {
      if (!q.trim() || !repoId || !currentBranch) {
        setFileResults([]);
        setFileLoading(false);
        return;
      }

      if (abortRef.current) abortRef.current.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setFileLoading(true);

      try {
        const p = new URLSearchParams({
          repo: repoId,
          query: q.trim(),
          type: "file",
          branch: currentBranch,
        });
        const res = await fetch(`/api/search?${p}`, { signal: controller.signal });
        const data = await res.json();
        if (!controller.signal.aborted) {
          setFileResults(data.results || []);
        }
      } catch {
        // ignore abort
      } finally {
        if (!controller.signal.aborted) setFileLoading(false);
      }
    },
    [repoId, currentBranch]
  );

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (!fileQuery.trim()) {
      setFileResults([]);
      setFileLoading(false);
      return;
    }

    debounceRef.current = setTimeout(() => doFileSearch(fileQuery), 200);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [fileQuery, doFileSearch]);

  const handleFileClick = (filePath: string) => {
    if (repoId && currentBranch) {
      router.push(`/repo/${repoId}/blob/${currentBranch}/${filePath}`);
      setFileQuery("");
      setFileResults([]);
    }
  };

  return (
    <aside
      className="flex flex-col border-r h-full"
      style={{
        width: sidebarCollapsed ? "48px" : "var(--sidebar-width)",
        background: "var(--card)",
        borderColor: "var(--border)",
        transition: "width 0.2s ease",
      }}
    >
      {/* Branch Switcher */}
      {repoId && currentBranch && onBranchChange && !sidebarCollapsed && (
        <div
          className="px-3 py-3 border-b"
          style={{ borderColor: "var(--border)" }}
        >
          <BranchSwitcher
            repoId={repoId}
            currentBranch={currentBranch}
            onBranchChange={onBranchChange}
          />
        </div>
      )}

      {/* File Search */}
      {repoId && currentBranch && !sidebarCollapsed && (
        <div
          className="px-3 py-2 border-b relative"
          style={{ borderColor: "var(--border)" }}
        >
          <div
            className="flex items-center gap-1.5 px-2 py-1.5 rounded-md"
            style={{
              background: "var(--background)",
              border: "1px solid var(--border)",
            }}
          >
            {fileLoading ? (
              <Loader2
                size={12}
                className="animate-spin shrink-0"
                style={{ color: "var(--accent)" }}
              />
            ) : (
              <Search size={12} className="shrink-0" style={{ color: "var(--muted)" }} />
            )}
            <input
              ref={inputRef}
              value={fileQuery}
              onChange={(e) => setFileQuery(e.target.value)}
              placeholder="Go to file..."
              className="flex-1 bg-transparent text-xs outline-none min-w-0"
              style={{ color: "var(--foreground)" }}
            />
          </div>

          {/* Dropdown results */}
          {fileResults.length > 0 && (
            <div
              className="absolute left-0 right-0 top-full z-50 mx-3 rounded-b-lg shadow-lg overflow-auto"
              style={{
                background: "var(--card)",
                border: "1px solid var(--border)",
                borderTop: "none",
                maxHeight: "300px",
              }}
            >
              {fileResults.slice(0, 20).map((f) => {
                const parts = f.path.split("/");
                const fileName = parts.pop() || "";
                const dir = parts.join("/");
                return (
                  <button
                    key={f.path}
                    onClick={() => handleFileClick(f.path)}
                    className="flex items-center gap-2 w-full px-2.5 py-1.5 text-left hover:bg-[var(--card-hover)] transition-colors"
                  >
                    <FileIcon name={fileName} size={14} />
                    <div className="flex-1 min-w-0">
                      <span className="text-xs font-medium truncate block">
                        {fileName}
                      </span>
                      {dir && (
                        <span
                          className="text-[10px] truncate block"
                          style={{ color: "var(--muted)" }}
                        >
                          {dir}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      <div className="flex-1 py-2">
        {SIDEBAR_ITEMS.map((item) => (
          <button
            key={item.id}
            onClick={() => handleClick(item.id)}
            className="flex items-center gap-3 w-full px-3 py-2 text-sm transition-colors"
            style={{
              color:
                sidebarSection === item.id
                  ? "var(--foreground)"
                  : "var(--muted)",
              background:
                sidebarSection === item.id
                  ? "var(--card-hover)"
                  : "transparent",
            }}
            title={item.label}
          >
            {item.icon}
            {!sidebarCollapsed && <span>{item.label}</span>}
          </button>
        ))}
      </div>

      <button
        onClick={toggleSidebar}
        className="flex items-center justify-center p-3 border-t transition-colors hover:bg-[var(--card-hover)]"
        style={{ borderColor: "var(--border)", color: "var(--muted)" }}
        title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        {sidebarCollapsed ? (
          <PanelLeft size={16} />
        ) : (
          <PanelLeftClose size={16} />
        )}
      </button>
    </aside>
  );
}
