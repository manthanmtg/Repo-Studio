"use client";

import { useState, useEffect, useRef } from "react";
import { GitBranch, ChevronDown, Check, Search } from "lucide-react";
import type { Branch } from "@/types/git";

interface BranchSwitcherProps {
  repoId: string;
  currentBranch: string;
  onBranchChange: (branch: string) => void;
}

export function BranchSwitcher({
  repoId,
  currentBranch,
  onBranchChange,
}: BranchSwitcherProps) {
  const [open, setOpen] = useState(false);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!open) return;
    if (branches.length > 0) return;

    async function loadBranches() {
      setLoading(true);
      try {
        const p = new URLSearchParams({ repo: repoId });
        const res = await fetch(`/api/branches?${p}`);
        const data = await res.json();
        if (data.branches) setBranches(data.branches);
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    }
    loadBranches();
  }, [open, repoId, branches.length]);

  useEffect(() => {
    if (open && inputRef.current) {
      inputRef.current.focus();
    }
  }, [open]);

  const filtered = branches.filter((b) =>
    b.name.toLowerCase().includes(filter.toLowerCase())
  );

  const handleSelect = (branchName: string) => {
    onBranchChange(branchName);
    setOpen(false);
    setFilter("");
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 w-full px-3 py-2 text-xs rounded-md transition-colors hover:bg-[var(--card-hover)]"
        style={{
          background: "var(--background)",
          border: "1px solid var(--border)",
          color: "var(--foreground)",
        }}
      >
        <GitBranch size={13} style={{ color: "var(--accent)" }} />
        <span className="truncate flex-1 text-left">{currentBranch}</span>
        <ChevronDown size={12} style={{ color: "var(--muted)" }} />
      </button>

      {open && (
        <div
          className="absolute top-full left-0 right-0 mt-1 z-50 rounded-lg overflow-hidden shadow-lg"
          style={{
            background: "var(--card)",
            border: "1px solid var(--border)",
          }}
        >
          {/* Search */}
          <div
            className="flex items-center gap-2 px-3 py-2 border-b"
            style={{ borderColor: "var(--border)" }}
          >
            <Search size={12} style={{ color: "var(--muted)" }} />
            <input
              ref={inputRef}
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter branches..."
              className="flex-1 bg-transparent text-xs outline-none"
              style={{ color: "var(--foreground)" }}
            />
          </div>

          {/* Branch list */}
          <div className="max-h-60 overflow-auto">
            {loading && (
              <div className="p-3 text-xs" style={{ color: "var(--muted)" }}>
                Loading branches...
              </div>
            )}
            {!loading && filtered.length === 0 && (
              <div className="p-3 text-xs" style={{ color: "var(--muted)" }}>
                No branches found
              </div>
            )}
            {filtered.map((b) => (
              <button
                key={b.name}
                onClick={() => handleSelect(b.name)}
                className="flex items-center gap-2 w-full px-3 py-1.5 text-xs text-left transition-colors hover:bg-[var(--card-hover)]"
                style={{
                  color:
                    b.name === currentBranch
                      ? "var(--accent)"
                      : "var(--foreground)",
                }}
              >
                {b.name === currentBranch ? (
                  <Check size={12} style={{ color: "var(--accent)" }} />
                ) : (
                  <span className="w-3" />
                )}
                <span className="truncate flex-1">{b.name}</span>
                {b.isCurrent && (
                  <span
                    className="text-[10px] px-1.5 py-0.5 rounded-full"
                    style={{
                      background: "rgba(63, 185, 80, 0.15)",
                      color: "var(--success)",
                    }}
                  >
                    HEAD
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
