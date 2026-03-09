"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import {
  FileCode,
  Copy,
  Check,
  History,
  Eye,
  Download,
} from "lucide-react";
import type { FileContent } from "@/types/git";
import { useUIStore } from "@/store/ui-store";

const MonacoEditor = dynamic(
  () => import("@monaco-editor/react").then((mod) => mod.default),
  { ssr: false, loading: () => <EditorSkeleton /> }
);

interface CodeViewerProps {
  repoId: string;
  branch: string;
  filePath: string;
  onBlame?: () => void;
  onHistory?: () => void;
}

export function CodeViewer({
  repoId,
  branch,
  filePath,
  onBlame,
  onHistory,
}: CodeViewerProps) {
  const [file, setFile] = useState<FileContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const theme = useUIStore((s) => s.theme);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({ repo: repoId, branch, path: filePath });
        const res = await fetch(`/api/blob?${params}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setFile(data);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load file");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [repoId, branch, filePath]);

  const handleCopy = async () => {
    if (file?.content) {
      await navigator.clipboard.writeText(file.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const lineCount = file?.content ? file.content.split("\n").length : 0;
  const fileName = filePath.split("/").pop() || filePath;

  if (loading) return <EditorSkeleton />;

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-sm" style={{ color: "var(--danger)" }}>
          {error}
        </p>
      </div>
    );
  }

  if (!file) return null;

  if (file.isBinary) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <FileCode
            size={40}
            className="mx-auto mb-3"
            style={{ color: "var(--muted)" }}
          />
          <p className="text-sm" style={{ color: "var(--muted)" }}>
            Binary file not displayed.
          </p>
        </div>
      </div>
    );
  }

  const monacoLang = mapLanguage(file.language);

  return (
    <div className="flex flex-col h-full">
      {/* File Header */}
      <div
        className="flex items-center justify-between px-4 py-2 border-b"
        style={{
          background: "var(--card)",
          borderColor: "var(--border)",
        }}
      >
        <div className="flex items-center gap-3">
          <FileCode size={16} style={{ color: "var(--accent)" }} />
          <span className="text-sm font-medium">{fileName}</span>
          <span className="text-xs" style={{ color: "var(--muted)" }}>
            {lineCount} lines
          </span>
          <span className="text-xs" style={{ color: "var(--muted)" }}>
            {formatSize(file.size)}
          </span>
          <span
            className="text-xs px-1.5 py-0.5 rounded"
            style={{
              background: "var(--background)",
              color: "var(--muted)",
            }}
          >
            {file.language}
          </span>
        </div>

        <div className="flex items-center gap-1">
          {onBlame && (
            <button
              onClick={onBlame}
              className="flex items-center gap-1 px-2 py-1 rounded text-xs hover:bg-[var(--card-hover)] transition-colors"
              style={{ color: "var(--muted)" }}
            >
              <Eye size={13} />
              Blame
            </button>
          )}
          {onHistory && (
            <button
              onClick={onHistory}
              className="flex items-center gap-1 px-2 py-1 rounded text-xs hover:bg-[var(--card-hover)] transition-colors"
              style={{ color: "var(--muted)" }}
            >
              <History size={13} />
              History
            </button>
          )}
          <button
            onClick={handleCopy}
            className="flex items-center gap-1 px-2 py-1 rounded text-xs hover:bg-[var(--card-hover)] transition-colors"
            style={{ color: "var(--muted)" }}
          >
            {copied ? <Check size={13} /> : <Copy size={13} />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </div>

      {/* Editor */}
      <div className="flex-1 min-h-0">
        <MonacoEditor
          height="100%"
          language={monacoLang}
          value={file.content}
          theme={theme === "dark" ? "vs-dark" : "vs"}
          options={{
            readOnly: true,
            minimap: { enabled: true },
            fontSize: 13,
            lineNumbers: "on",
            scrollBeyondLastLine: false,
            wordWrap: "off",
            renderLineHighlight: "line",
            contextmenu: false,
            automaticLayout: true,
          }}
        />
      </div>
    </div>
  );
}

function EditorSkeleton() {
  return (
    <div className="flex flex-col h-full">
      <div
        className="h-10 border-b animate-pulse"
        style={{ background: "var(--card)", borderColor: "var(--border)" }}
      />
      <div className="flex-1 p-4 space-y-2">
        {Array.from({ length: 20 }).map((_, i) => (
          <div
            key={i}
            className="h-4 rounded animate-pulse"
            style={{
              background: "var(--card)",
              width: `${Math.random() * 60 + 20}%`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function mapLanguage(lang: string): string {
  const map: Record<string, string> = {
    typescriptreact: "typescript",
    javascriptreact: "javascript",
    shellscript: "shell",
  };
  return map[lang] || lang;
}
