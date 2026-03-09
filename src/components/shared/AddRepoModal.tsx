"use client";

import { useState } from "react";
import { FolderOpen, X, Loader2 } from "lucide-react";

interface AddRepoModalProps {
  open: boolean;
  onClose: () => void;
  onAdd: (path: string) => Promise<void>;
}

export function AddRepoModal({ open, onClose, onAdd }: AddRepoModalProps) {
  const [path, setPath] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const trimmed = path.trim();
    if (!trimmed) {
      setError("Please enter a repository path");
      return;
    }

    setLoading(true);
    try {
      await onAdd(trimmed);
      setPath("");
      onClose();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to add repository";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,0.6)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-lg p-6"
        style={{
          background: "var(--card)",
          border: "1px solid var(--border)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold">Add Repository</h2>
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-[var(--card-hover)] transition-colors"
            style={{ color: "var(--muted)" }}
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <label
            className="block text-xs mb-2"
            style={{ color: "var(--muted)" }}
          >
            Repository path (absolute)
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <FolderOpen
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2"
                style={{ color: "var(--muted)" }}
              />
              <input
                type="text"
                value={path}
                onChange={(e) => setPath(e.target.value)}
                placeholder="/Users/you/projects/my-repo"
                className="w-full pl-9 pr-3 py-2 rounded-md text-sm outline-none"
                style={{
                  background: "var(--background)",
                  border: "1px solid var(--border)",
                  color: "var(--foreground)",
                }}
                autoFocus
                disabled={loading}
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 rounded-md text-sm font-medium transition-colors"
              style={{
                background: "var(--accent)",
                color: "#fff",
                opacity: loading ? 0.6 : 1,
              }}
            >
              {loading ? <Loader2 size={14} className="animate-spin" /> : "Add"}
            </button>
          </div>

          {error && (
            <p className="mt-2 text-xs" style={{ color: "var(--danger)" }}>
              {error}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
