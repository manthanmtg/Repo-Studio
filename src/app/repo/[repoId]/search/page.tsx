"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, useEffect, useRef, useCallback } from "react";
import {
  Search,
  FileText,
  FileCode,
  GitCommitHorizontal,
  AlignLeft,
  Loader2,
  Regex,
  X,
  FolderOpen,
} from "lucide-react";
import { useRepoStore } from "@/store/repo-store";
import type { Commit } from "@/types/git";

type SearchType = "text" | "file" | "commit";

interface TextResult {
  path: string;
  lineNumber: number;
  match: string;
  contextBefore?: string[];
  contextAfter?: string[];
}

interface FileResult {
  path: string;
  score: number;
}

export default function SearchPage() {
  const params = useParams();
  const router = useRouter();
  const repoId = params.repoId as string;
  const { openTabs, activeTabIndex } = useRepoStore();
  const branch = openTabs[activeTabIndex]?.branch || "main";

  const [query, setQuery] = useState("");
  const [searchType, setSearchType] = useState<SearchType>("text");
  const [regexMode, setRegexMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [textResults, setTextResults] = useState<TextResult[]>([]);
  const [fileResults, setFileResults] = useState<FileResult[]>([]);
  const [commitResults, setCommitResults] = useState<Commit[]>([]);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");
  const abortRef = useRef<AbortController | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const executeSearch = useCallback(
    async (q: string, type: SearchType, useRegex: boolean) => {
      if (!q.trim()) {
        setSearched(false);
        setTextResults([]);
        setFileResults([]);
        setCommitResults([]);
        setError("");
        return;
      }

      if (abortRef.current) abortRef.current.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setSearched(true);
      setError("");

      try {
        const p = new URLSearchParams({
          repo: repoId,
          query: q.trim(),
          type,
          branch,
        });
        if (type === "text" && useRegex) p.set("regex", "true");

        const res = await fetch(`/api/search?${p}`, {
          signal: controller.signal,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);

        if (type === "text") {
          setTextResults(data.results || []);
          setFileResults([]);
          setCommitResults([]);
        } else if (type === "file") {
          setFileResults(data.results || []);
          setTextResults([]);
          setCommitResults([]);
        } else if (type === "commit") {
          setCommitResults(data.results || []);
          setTextResults([]);
          setFileResults([]);
        }
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Search failed");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    },
    [repoId, branch]
  );

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (!query.trim()) {
      setSearched(false);
      setTextResults([]);
      setFileResults([]);
      setCommitResults([]);
      setError("");
      setLoading(false);
      return;
    }

    const delay = searchType === "text" ? 350 : 250;
    debounceRef.current = setTimeout(() => {
      executeSearch(query, searchType, regexMode);
    }, delay);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, searchType, regexMode, executeSearch]);

  const types: { id: SearchType; label: string; icon: React.ReactNode }[] = [
    { id: "text", label: "Text", icon: <AlignLeft size={13} /> },
    { id: "file", label: "Files", icon: <FileText size={13} /> },
    { id: "commit", label: "Commits", icon: <GitCommitHorizontal size={13} /> },
  ];

  const hasResults =
    textResults.length > 0 ||
    fileResults.length > 0 ||
    commitResults.length > 0;

  return (
    <div className="p-6 max-w-4xl">
      <div className="flex items-center gap-2 mb-6">
        <Search size={20} style={{ color: "var(--accent)" }} />
        <h2 className="text-lg font-semibold">Search</h2>
      </div>

      {/* Search Bar */}
      <div className="mb-4">
        <div
          className="flex items-center gap-2 px-3 py-2.5 rounded-lg"
          style={{
            background: "var(--card)",
            border: "1px solid var(--border)",
          }}
        >
          {loading ? (
            <Loader2
              size={14}
              className="animate-spin shrink-0"
              style={{ color: "var(--accent)" }}
            />
          ) : (
            <Search size={14} className="shrink-0" style={{ color: "var(--muted)" }} />
          )}
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              searchType === "text"
                ? regexMode
                  ? "Search with regex (e.g. import.*React)..."
                  : "Search file contents..."
                : searchType === "file"
                ? "Fuzzy search file names..."
                : "Search commit messages..."
            }
            className="flex-1 bg-transparent text-sm outline-none"
            style={{ color: "var(--foreground)" }}
            autoFocus
          />
          {/* Regex toggle (only for text search) */}
          {searchType === "text" && (
            <button
              onClick={() => setRegexMode(!regexMode)}
              className="shrink-0 p-1 rounded transition-colors"
              style={{
                background: regexMode ? "var(--accent)" : "transparent",
                color: regexMode ? "#fff" : "var(--muted)",
                border: regexMode ? "none" : "1px solid var(--border)",
              }}
              title={regexMode ? "Regex mode ON" : "Regex mode OFF"}
            >
              <Regex size={13} />
            </button>
          )}
          {query && (
            <button
              onClick={() => setQuery("")}
              className="shrink-0 p-1 rounded hover:bg-[var(--card-hover)] transition-colors"
              style={{ color: "var(--muted)" }}
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Type Tabs */}
      <div className="flex gap-1 mb-6">
        {types.map((t) => (
          <button
            key={t.id}
            onClick={() => setSearchType(t.id)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors"
            style={{
              background:
                searchType === t.id ? "var(--accent)" : "var(--card)",
              color: searchType === t.id ? "#fff" : "var(--muted)",
              border:
                searchType === t.id
                  ? "1px solid var(--accent)"
                  : "1px solid var(--border)",
            }}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
        {searched && hasResults && (
          <span className="ml-auto text-xs self-center" style={{ color: "var(--muted)" }}>
            {textResults.length + fileResults.length + commitResults.length} result
            {textResults.length + fileResults.length + commitResults.length !== 1 ? "s" : ""}
          </span>
        )}
      </div>

      {/* Error */}
      {error && (
        <div
          className="p-4 rounded-lg mb-4"
          style={{
            background: "rgba(248, 81, 73, 0.08)",
            border: "1px solid var(--danger)",
          }}
        >
          <p className="text-sm" style={{ color: "var(--danger)" }}>
            {error}
          </p>
        </div>
      )}

      {/* No results */}
      {!loading && searched && !hasResults && !error && (
        <div
          className="text-center py-12 rounded-lg"
          style={{
            background: "var(--card)",
            border: "1px dashed var(--border)",
          }}
        >
          <Search
            size={40}
            className="mx-auto mb-3"
            style={{ color: "var(--muted)" }}
          />
          <p className="text-sm" style={{ color: "var(--muted)" }}>
            No results found for &quot;{query}&quot;
          </p>
          {searchType === "file" && (
            <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>
              Try a shorter query — file search uses fuzzy matching
            </p>
          )}
        </div>
      )}

      {/* Text Results — with context previews + match highlighting */}
      {textResults.length > 0 && (
        <div className="space-y-2">
          {groupByFile(textResults).map(([filePath, matches]) => (
            <div
              key={filePath}
              className="rounded-lg overflow-hidden"
              style={{
                border: "1px solid var(--border)",
                background: "var(--card)",
              }}
            >
              <button
                onClick={() =>
                  router.push(`/repo/${repoId}/blob/${branch}/${filePath}`)
                }
                className="flex items-center gap-2 w-full px-3 py-2 text-left hover:bg-[var(--card-hover)] transition-colors"
              >
                <FileCode size={14} style={{ color: "var(--accent)" }} />
                <span className="text-xs font-semibold truncate flex-1">
                  {highlightPath(filePath, query)}
                </span>
                <span
                  className="text-[10px] shrink-0 px-1.5 py-0.5 rounded-full"
                  style={{
                    background: "var(--background)",
                    color: "var(--muted)",
                  }}
                >
                  {matches.length}
                </span>
              </button>
              <div
                className="text-xs font-mono border-t"
                style={{ borderColor: "var(--border)" }}
              >
                {matches.map((m, i) => (
                  <div
                    key={i}
                    className="border-b last:border-b-0 hover:bg-[var(--card-hover)] transition-colors cursor-pointer"
                    style={{ borderColor: "var(--border)" }}
                    onClick={() =>
                      router.push(
                        `/repo/${repoId}/blob/${branch}/${filePath}`
                      )
                    }
                  >
                    {/* Context before */}
                    {m.contextBefore?.map((ctx, ci) => (
                      <div key={`b${ci}`} className="flex gap-0 px-1">
                        <span
                          className="select-none shrink-0 w-10 text-right pr-2 py-px"
                          style={{ color: "var(--muted)", opacity: 0.5 }}
                        >
                          {m.lineNumber - (m.contextBefore?.length || 0) + ci}
                        </span>
                        <span
                          className="flex-1 py-px px-2 truncate"
                          style={{ color: "var(--muted)" }}
                        >
                          {ctx}
                        </span>
                      </div>
                    ))}
                    {/* Match line — highlighted */}
                    <div
                      className="flex gap-0 px-1"
                      style={{
                        background: "rgba(88, 166, 255, 0.07)",
                      }}
                    >
                      <span
                        className="select-none shrink-0 w-10 text-right pr-2 py-px font-medium"
                        style={{ color: "var(--accent)" }}
                      >
                        {m.lineNumber}
                      </span>
                      <span className="flex-1 py-px px-2 truncate">
                        <HighlightMatch text={m.match} query={regexMode ? "" : query} />
                      </span>
                    </div>
                    {/* Context after */}
                    {m.contextAfter?.map((ctx, ci) => (
                      <div key={`a${ci}`} className="flex gap-0 px-1">
                        <span
                          className="select-none shrink-0 w-10 text-right pr-2 py-px"
                          style={{ color: "var(--muted)", opacity: 0.5 }}
                        >
                          {m.lineNumber + 1 + ci}
                        </span>
                        <span
                          className="flex-1 py-px px-2 truncate"
                          style={{ color: "var(--muted)" }}
                        >
                          {ctx}
                        </span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* File Results — with fuzzy match highlighting + score badge */}
      {fileResults.length > 0 && (
        <div className="space-y-1">
          {fileResults.map((f) => {
            const parts = f.path.split("/");
            const fileName = parts.pop() || "";
            const dir = parts.join("/");
            return (
              <button
                key={f.path}
                onClick={() =>
                  router.push(`/repo/${repoId}/blob/${branch}/${f.path}`)
                }
                className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-left hover:bg-[var(--card-hover)] transition-colors"
                style={{ border: "1px solid var(--border)" }}
              >
                <FileText size={14} className="shrink-0" style={{ color: "var(--accent)" }} />
                <div className="flex-1 min-w-0">
                  <span className="text-sm font-medium">
                    <HighlightMatch text={fileName} query={query} />
                  </span>
                  {dir && (
                    <div className="flex items-center gap-1 mt-0.5">
                      <FolderOpen size={10} style={{ color: "var(--muted)" }} />
                      <span
                        className="text-[11px] truncate"
                        style={{ color: "var(--muted)" }}
                      >
                        {dir}
                      </span>
                    </div>
                  )}
                </div>
                <span
                  className="shrink-0 text-[10px] px-1.5 py-0.5 rounded-full tabular-nums"
                  style={{
                    background: scoreColor(f.score),
                    color: "#fff",
                  }}
                >
                  {f.score >= 800 ? "exact" : f.score >= 600 ? "path" : "fuzzy"}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Commit Results */}
      {commitResults.length > 0 && (
        <div className="space-y-1">
          {commitResults.map((c) => (
            <button
              key={c.hash}
              onClick={() => router.push(`/repo/${repoId}/commit/${c.hash}`)}
              className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-left hover:bg-[var(--card-hover)] transition-colors"
              style={{ border: "1px solid var(--border)" }}
            >
              <GitCommitHorizontal
                size={14}
                className="shrink-0"
                style={{ color: "var(--accent)" }}
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm">
                  <HighlightMatch text={c.message} query={query} />
                </p>
                <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
                  {c.shortHash} · {c.author} ·{" "}
                  {new Date(c.date).toLocaleDateString()}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!searched && !loading && (
        <div
          className="text-center py-12 rounded-lg"
          style={{
            background: "var(--card)",
            border: "1px dashed var(--border)",
          }}
        >
          <Search
            size={40}
            className="mx-auto mb-3"
            style={{ color: "var(--muted)" }}
          />
          <p className="text-sm" style={{ color: "var(--muted)" }}>
            Search for files, text content, or commit messages
          </p>
          <div
            className="flex items-center justify-center gap-4 mt-3 text-[11px]"
            style={{ color: "var(--muted)" }}
          >
            <span><kbd className="px-1 py-0.5 rounded" style={{ background: "var(--background)", border: "1px solid var(--border)" }}>Text</kbd> git grep</span>
            <span><kbd className="px-1 py-0.5 rounded" style={{ background: "var(--background)", border: "1px solid var(--border)" }}>Files</kbd> fuzzy match</span>
            <span><kbd className="px-1 py-0.5 rounded" style={{ background: "var(--background)", border: "1px solid var(--border)" }}>.*</kbd> regex</span>
          </div>
        </div>
      )}
    </div>
  );
}

// --- Helper Components ---

function HighlightMatch({ text, query }: { text: string; query: string }) {
  if (!query || !text) {
    return <span style={{ color: "var(--foreground)" }}>{text}</span>;
  }

  const lowerText = text.toLowerCase();
  const lowerQuery = query.toLowerCase();
  const parts: { text: string; highlight: boolean }[] = [];
  let lastIndex = 0;

  let searchIdx = lowerText.indexOf(lowerQuery);
  while (searchIdx !== -1) {
    if (searchIdx > lastIndex) {
      parts.push({ text: text.slice(lastIndex, searchIdx), highlight: false });
    }
    parts.push({
      text: text.slice(searchIdx, searchIdx + query.length),
      highlight: true,
    });
    lastIndex = searchIdx + query.length;
    searchIdx = lowerText.indexOf(lowerQuery, lastIndex);
  }

  if (lastIndex < text.length) {
    parts.push({ text: text.slice(lastIndex), highlight: false });
  }

  if (parts.length === 0) {
    return <span style={{ color: "var(--foreground)" }}>{text}</span>;
  }

  return (
    <span>
      {parts.map((p, i) =>
        p.highlight ? (
          <mark
            key={i}
            className="rounded px-0.5"
            style={{
              background: "rgba(88, 166, 255, 0.25)",
              color: "var(--accent)",
            }}
          >
            {p.text}
          </mark>
        ) : (
          <span key={i} style={{ color: "var(--foreground)" }}>
            {p.text}
          </span>
        )
      )}
    </span>
  );
}

function highlightPath(filePath: string, query: string): React.ReactNode {
  const parts = filePath.split("/");
  const fileName = parts.pop() || "";
  const dir = parts.length > 0 ? parts.join("/") + "/" : "";
  return (
    <>
      <span style={{ color: "var(--muted)" }}>{dir}</span>
      <HighlightMatch text={fileName} query={query} />
    </>
  );
}

function scoreColor(score: number): string {
  if (score >= 800) return "rgba(63, 185, 80, 0.8)";
  if (score >= 600) return "rgba(88, 166, 255, 0.7)";
  return "rgba(210, 153, 34, 0.7)";
}

function groupByFile(
  results: TextResult[]
): [string, TextResult[]][] {
  const map = new Map<string, TextResult[]>();
  for (const r of results) {
    const existing = map.get(r.path) || [];
    existing.push(r);
    map.set(r.path, existing);
  }
  return Array.from(map.entries());
}
