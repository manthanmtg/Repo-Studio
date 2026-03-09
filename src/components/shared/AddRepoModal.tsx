"use client";

import { useState } from "react";
import { FolderOpen, X, Loader2, AlertTriangle } from "lucide-react";

interface AddRepoModalProps {
  open: boolean;
  onClose: () => void;
  onAdd: (handle: FileSystemDirectoryHandle) => Promise<void>;
}

export function AddRepoModal({ open, onClose, onAdd }: AddRepoModalProps) {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedName, setSelectedName] = useState("");

  if (!open) return null;

  const supportsDirectoryPicker = typeof window !== "undefined" && "showDirectoryPicker" in window;

  const handlePickDirectory = async () => {
    setError("");
    try {
      const handle = await (window as any).showDirectoryPicker({ mode: "read" });
      setSelectedName(handle.name);
      setLoading(true);
      await onAdd(handle);
      setSelectedName("");
      onClose();
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === "AbortError") {
        // User cancelled the picker
        return;
      }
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

        {!supportsDirectoryPicker ? (
          <div
            className="flex items-start gap-3 p-4 rounded-lg text-sm"
            style={{
              background: "var(--background)",
              border: "1px solid var(--border)",
            }}
          >
            <AlertTriangle size={18} className="shrink-0 mt-0.5" style={{ color: "var(--warning, #f59e0b)" }} />
            <div>
              <p className="font-medium mb-1">Browser not supported</p>
              <p className="text-xs" style={{ color: "var(--muted)" }}>
                RepoStudio requires the File System Access API, which is only available in <strong>Chrome</strong>, <strong>Edge</strong>, or <strong>Arc</strong>. Please open this app in a Chromium-based browser.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-xs" style={{ color: "var(--muted)" }}>
              Select a local Git repository folder. Your browser will ask for read permission.
            </p>

            <button
              onClick={handlePickDirectory}
              disabled={loading}
              className="flex items-center justify-center gap-2 w-full py-3 rounded-lg text-sm font-medium transition-colors"
              style={{
                background: "var(--accent)",
                color: "#fff",
                opacity: loading ? 0.6 : 1,
              }}
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Opening {selectedName}…
                </>
              ) : (
                <>
                  <FolderOpen size={16} />
                  Choose Repository Folder
                </>
              )}
            </button>

            {error && (
              <p className="text-xs" style={{ color: "var(--danger)" }}>
                {error}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
