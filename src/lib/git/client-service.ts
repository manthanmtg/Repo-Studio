/**
 * Client-side Git service using isomorphic-git.
 *
 * Replaces the server-side service.ts that used child_process.
 * All operations run in the browser via the File System Access API.
 */

import git from "isomorphic-git";
import { diffLines } from "diff";
import { createFsAdapter, type FsAdapter } from "@/lib/fs-adapter";
import type {
  TreeEntry,
  FileContent,
  Commit,
  CommitDetail,
  CommitFile,
  BlameLine,
  Branch,
  Tag,
} from "@/types/git";

// ---------------------------------------------------------------------------
// Handle registry — maps repoId → { handle, fs }
// ---------------------------------------------------------------------------

interface RepoRef {
  handle: FileSystemDirectoryHandle;
  fs: FsAdapter;
}

const repoRefs = new Map<string, RepoRef>();

export function registerRepo(
  repoId: string,
  handle: FileSystemDirectoryHandle
) {
  const fs = createFsAdapter(handle);
  repoRefs.set(repoId, { handle, fs });
}

export function unregisterRepo(repoId: string) {
  repoRefs.delete(repoId);
}

function getRef(repoId: string): RepoRef {
  const ref = repoRefs.get(repoId);
  if (!ref) throw new Error(`Repository "${repoId}" is not loaded. Please re-open it.`);
  return ref;
}

// Consistent dir value for isomorphic-git (maps to root of the handle)
const DIR = "/";

// ---------------------------------------------------------------------------
// Repository
// ---------------------------------------------------------------------------

export async function validateRepo(
  handle: FileSystemDirectoryHandle
): Promise<boolean> {
  // First check: does .git exist as a directory (or file for worktrees)?
  try {
    await handle.getDirectoryHandle(".git");
  } catch {
    try {
      // .git can be a file in worktrees/submodules
      await handle.getFileHandle(".git");
    } catch {
      return false;
    }
  }

  // Second check: can isomorphic-git read the repo?
  try {
    const fs = createFsAdapter(handle);
    await git.resolveRef({ fs, dir: DIR, ref: "HEAD" });
    return true;
  } catch (err) {
    console.warn("[RepoStudio] .git exists but isomorphic-git failed:", err);
    // .git exists, so treat it as valid — isomorphic-git will retry later
    return true;
  }
}

export async function getDefaultBranch(repoId: string): Promise<string> {
  const { fs } = getRef(repoId);
  try {
    const head = await git.currentBranch({ fs, dir: DIR, fullname: false });
    if (head) return head;
  } catch {
    // fallback
  }
  try {
    const branches = await git.listBranches({ fs, dir: DIR });
    if (branches.includes("main")) return "main";
    if (branches.includes("master")) return "master";
    if (branches.length > 0) return branches[0];
  } catch {
    // ignore
  }
  return "main";
}

export async function getCurrentBranch(repoId: string): Promise<string> {
  const { fs } = getRef(repoId);
  const branch = await git.currentBranch({ fs, dir: DIR, fullname: false });
  return branch || "HEAD";
}

// ---------------------------------------------------------------------------
// File Tree
// ---------------------------------------------------------------------------

export async function getTree(
  repoId: string,
  branch: string,
  treePath: string = ""
): Promise<TreeEntry[]> {
  const { fs } = getRef(repoId);

  const oid = await git.resolveRef({ fs, dir: DIR, ref: branch });
  const { tree: rootTree } = await git.readTree({ fs, dir: DIR, oid });

  // If treePath is specified, walk to the subtree
  let tree = rootTree;
  if (treePath) {
    const parts = treePath.split("/").filter(Boolean);
    for (const part of parts) {
      const entry = tree.find((e) => e.path === part);
      if (!entry || entry.type !== "tree") {
        throw new Error(`Path not found: ${treePath}`);
      }
      const sub = await git.readTree({ fs, dir: DIR, oid: entry.oid });
      tree = sub.tree;
    }
  }

  const entries: TreeEntry[] = [];
  for (const entry of tree) {
    const isDir = entry.type === "tree";
    let size = 0;
    if (!isDir) {
      try {
        const { blob } = await git.readBlob({ fs, dir: DIR, oid: entry.oid });
        size = blob.length;
      } catch {
        // ignore size errors
      }
    }
    entries.push({
      name: entry.path,
      type: isDir ? "tree" : "blob",
      size,
      path: treePath ? `${treePath}/${entry.path}` : entry.path,
      mode: String(entry.mode),
      hash: entry.oid,
    });
  }

  return entries;
}

// ---------------------------------------------------------------------------
// File Content
// ---------------------------------------------------------------------------

export async function getFileContent(
  repoId: string,
  branch: string,
  filePath: string
): Promise<FileContent> {
  const { fs } = getRef(repoId);

  const oid = await git.resolveRef({ fs, dir: DIR, ref: branch });
  const blobOid = await resolveFilePath(fs, oid, filePath);
  const { blob } = await git.readBlob({ fs, dir: DIR, oid: blobOid });

  const isBinary = blob.some((b) => b === 0);
  const content = isBinary ? "" : new TextDecoder().decode(blob);
  const ext = filePath.split(".").pop() || "";

  return {
    content,
    size: blob.length,
    language: detectLanguage(ext),
    isBinary,
  };
}

// ---------------------------------------------------------------------------
// Blame (simplified — walks file history and attributes lines)
// ---------------------------------------------------------------------------

export async function getBlame(
  repoId: string,
  branch: string,
  filePath: string
): Promise<BlameLine[]> {
  const { fs } = getRef(repoId);

  // Get commits that touched this file (limit to 200 for perf)
  const commits = await git.log({ fs, dir: DIR, ref: branch, filepath: filePath });
  const limited = commits.slice(0, 200);

  if (limited.length === 0) return [];

  // Get current file content
  const headOid = limited[0].oid;
  let currentContent: string;
  try {
    const blobOid = await resolveFilePath(fs, headOid, filePath);
    const { blob } = await git.readBlob({ fs, dir: DIR, oid: blobOid });
    currentContent = new TextDecoder().decode(blob);
  } catch {
    return [];
  }

  const currentLines = currentContent.split("\n");
  // Initialize: all lines attributed to most recent commit
  const attribution: {
    commitHash: string;
    author: string;
    email: string;
    date: string;
    summary: string;
  }[] = currentLines.map(() => ({
    commitHash: limited[0].oid,
    author: limited[0].commit.author.name,
    email: limited[0].commit.author.email,
    date: new Date(limited[0].commit.author.timestamp * 1000).toISOString(),
    summary: limited[0].commit.message.split("\n")[0],
  }));

  // Walk backwards through commits and refine attribution
  let prevContent = currentContent;
  for (let i = 1; i < limited.length; i++) {
    const commit = limited[i];
    let oldContent: string;
    try {
      const blobOid = await resolveFilePath(fs, commit.oid, filePath);
      const { blob } = await git.readBlob({ fs, dir: DIR, oid: blobOid });
      oldContent = new TextDecoder().decode(blob);
    } catch {
      break; // file didn't exist before this commit
    }

    // Find lines that are the same in the older version — those existed before
    const prevLines = prevContent.split("\n");
    const oldLines = oldContent.split("\n");
    const changes = diffLines(oldContent, prevContent);

    let oldIdx = 0;
    let newIdx = 0;
    for (const change of changes) {
      const count = change.count || 0;
      if (!change.added && !change.removed) {
        // Unchanged lines — attribute to older commit
        for (let j = 0; j < count; j++) {
          if (newIdx + j < attribution.length) {
            // Find the line index in current content
            const line = prevLines[newIdx + j];
            const currentIdx = findLineIndex(currentLines, line, attribution, commit.oid);
            if (currentIdx >= 0) {
              attribution[currentIdx] = {
                commitHash: commit.oid,
                author: commit.commit.author.name,
                email: commit.commit.author.email,
                date: new Date(commit.commit.author.timestamp * 1000).toISOString(),
                summary: commit.commit.message.split("\n")[0],
              };
            }
          }
        }
        oldIdx += count;
        newIdx += count;
      } else if (change.added) {
        newIdx += count;
      } else if (change.removed) {
        oldIdx += count;
      }
    }

    prevContent = oldContent;
  }

  return currentLines.map((line, i) => ({
    lineNumber: i + 1,
    content: line,
    commitHash: attribution[i].commitHash,
    shortHash: attribution[i].commitHash.substring(0, 7),
    author: attribution[i].author,
    email: attribution[i].email,
    date: attribution[i].date,
    summary: attribution[i].summary,
  }));
}

function findLineIndex(
  lines: string[],
  target: string,
  attribution: { commitHash: string }[],
  currentCommitOid: string
): number {
  // Find a line that matches and is still attributed to the newer commit
  for (let i = 0; i < lines.length; i++) {
    if (lines[i] === target && attribution[i].commitHash !== currentCommitOid) {
      return i;
    }
  }
  return -1;
}

// ---------------------------------------------------------------------------
// Commits
// ---------------------------------------------------------------------------

export async function getCommits(
  repoId: string,
  branch: string,
  options: {
    page?: number;
    limit?: number;
    path?: string;
  } = {}
): Promise<{ commits: Commit[]; hasMore: boolean }> {
  const { fs } = getRef(repoId);

  const limit = options.limit || 50;
  const skip = ((options.page || 1) - 1) * limit;

  const logOpts: Parameters<typeof git.log>[0] = {
    fs,
    dir: DIR,
    ref: branch,
    depth: skip + limit + 1,
  };

  if (options.path) {
    logOpts.filepath = options.path;
  }

  const entries = await git.log(logOpts);

  const sliced = entries.slice(skip, skip + limit + 1);
  const hasMore = sliced.length > limit;
  if (hasMore) sliced.pop();

  const commits: Commit[] = sliced.map((entry) => ({
    hash: entry.oid,
    shortHash: entry.oid.substring(0, 7),
    author: entry.commit.author.name,
    email: entry.commit.author.email,
    date: new Date(entry.commit.author.timestamp * 1000).toISOString(),
    message: entry.commit.message.split("\n")[0],
  }));

  return { commits, hasMore };
}

// ---------------------------------------------------------------------------
// Commit Detail
// ---------------------------------------------------------------------------

export async function getCommitDetail(
  repoId: string,
  hash: string
): Promise<CommitDetail> {
  const { fs } = getRef(repoId);

  const { commit, oid } = await git.readCommit({ fs, dir: DIR, oid: hash });
  const parents = commit.parent;

  // Compare trees to find changed files
  const files: CommitFile[] = [];
  if (parents.length > 0) {
    const parentOid = parents[0];
    const changes = await compareTreesFlat(fs, parentOid, oid);
    files.push(...changes);
  } else {
    // Initial commit: all files are "added"
    const allFiles = await listAllFiles(fs, oid);
    for (const f of allFiles) {
      files.push({ path: f, status: "added", additions: 0, deletions: 0 });
    }
  }

  // Count additions/deletions for each file
  for (const file of files) {
    try {
      let oldContent = "";
      let newContent = "";

      if (file.status !== "added" && parents.length > 0) {
        try {
          const blobOid = await resolveFilePath(fs, parents[0], file.path);
          const { blob } = await git.readBlob({ fs, dir: DIR, oid: blobOid });
          oldContent = new TextDecoder().decode(blob);
        } catch {
          // file didn't exist
        }
      }
      if (file.status !== "deleted") {
        try {
          const blobOid = await resolveFilePath(fs, oid, file.path);
          const { blob } = await git.readBlob({ fs, dir: DIR, oid: blobOid });
          newContent = new TextDecoder().decode(blob);
        } catch {
          // file deleted
        }
      }

      const diffs = diffLines(oldContent, newContent);
      let additions = 0;
      let deletions = 0;
      for (const d of diffs) {
        if (d.added) additions += d.count || 0;
        if (d.removed) deletions += d.count || 0;
      }
      file.additions = additions;
      file.deletions = deletions;
    } catch {
      // skip stats for this file
    }
  }

  return {
    hash: oid,
    shortHash: oid.substring(0, 7),
    author: commit.author.name,
    email: commit.author.email,
    date: new Date(commit.author.timestamp * 1000).toISOString(),
    message: commit.message.split("\n")[0],
    parents,
    body: commit.message.split("\n").slice(1).join("\n").trim(),
    files,
  };
}

// ---------------------------------------------------------------------------
// Diff
// ---------------------------------------------------------------------------

export async function getFileDiff(
  repoId: string,
  hash: string,
  filePath: string
): Promise<{ oldContent: string; newContent: string; patch: string }> {
  const { fs } = getRef(repoId);

  const { commit } = await git.readCommit({ fs, dir: DIR, oid: hash });
  const parents = commit.parent;

  let oldContent = "";
  if (parents.length > 0) {
    try {
      const blobOid = await resolveFilePath(fs, parents[0], filePath);
      const { blob } = await git.readBlob({ fs, dir: DIR, oid: blobOid });
      oldContent = new TextDecoder().decode(blob);
    } catch {
      // file didn't exist before
    }
  }

  let newContent = "";
  try {
    const blobOid = await resolveFilePath(fs, hash, filePath);
    const { blob } = await git.readBlob({ fs, dir: DIR, oid: blobOid });
    newContent = new TextDecoder().decode(blob);
  } catch {
    // file was deleted
  }

  // Generate unified diff patch
  const changes = diffLines(oldContent, newContent);
  const patchLines: string[] = [];
  patchLines.push(`--- a/${filePath}`);
  patchLines.push(`+++ b/${filePath}`);

  let oldLine = 1;
  let newLine = 1;
  for (const change of changes) {
    const count = change.count || 0;
    const lines = change.value.split("\n");
    // Remove trailing empty string from split
    if (lines[lines.length - 1] === "") lines.pop();

    if (change.added) {
      for (const l of lines) patchLines.push(`+${l}`);
      newLine += count;
    } else if (change.removed) {
      for (const l of lines) patchLines.push(`-${l}`);
      oldLine += count;
    } else {
      for (const l of lines) patchLines.push(` ${l}`);
      oldLine += count;
      newLine += count;
    }
  }

  return { oldContent, newContent, patch: patchLines.join("\n") };
}

// ---------------------------------------------------------------------------
// Compare Branches
// ---------------------------------------------------------------------------

export async function compareBranches(
  repoId: string,
  base: string,
  head: string
): Promise<{
  files: {
    path: string;
    status: string;
    additions: number;
    deletions: number;
    patch: string;
  }[];
  stats: { additions: number; deletions: number; filesChanged: number };
}> {
  const { fs } = getRef(repoId);

  const baseOid = await git.resolveRef({ fs, dir: DIR, ref: base });
  const headOid = await git.resolveRef({ fs, dir: DIR, ref: head });

  const changes = await compareTreesFlat(fs, baseOid, headOid);

  let totalAdditions = 0;
  let totalDeletions = 0;

  for (const file of changes) {
    try {
      let oldContent = "";
      let newContent = "";

      if (file.status !== "added") {
        try {
          const blobOid = await resolveFilePath(fs, baseOid, file.path);
          const { blob } = await git.readBlob({ fs, dir: DIR, oid: blobOid });
          oldContent = new TextDecoder().decode(blob);
        } catch { /* ignore */ }
      }
      if (file.status !== "deleted") {
        try {
          const blobOid = await resolveFilePath(fs, headOid, file.path);
          const { blob } = await git.readBlob({ fs, dir: DIR, oid: blobOid });
          newContent = new TextDecoder().decode(blob);
        } catch { /* ignore */ }
      }

      const diffs = diffLines(oldContent, newContent);
      let additions = 0;
      let deletions = 0;
      for (const d of diffs) {
        if (d.added) additions += d.count || 0;
        if (d.removed) deletions += d.count || 0;
      }
      file.additions = additions;
      file.deletions = deletions;
      totalAdditions += additions;
      totalDeletions += deletions;
    } catch {
      // skip
    }
  }

  return {
    files: changes.map((f) => ({ ...f, patch: "" })),
    stats: {
      additions: totalAdditions,
      deletions: totalDeletions,
      filesChanged: changes.length,
    },
  };
}

// ---------------------------------------------------------------------------
// Branches
// ---------------------------------------------------------------------------

export async function getBranches(repoId: string): Promise<Branch[]> {
  const { fs } = getRef(repoId);

  const branchNames = await git.listBranches({ fs, dir: DIR });
  const currentBranch = await git.currentBranch({ fs, dir: DIR, fullname: false });

  // Resolve all branches in parallel for performance
  const branches = await Promise.all(
    branchNames.map(async (name): Promise<Branch> => {
      try {
        const oid = await git.resolveRef({ fs, dir: DIR, ref: name });
        const { commit } = await git.readCommit({ fs, dir: DIR, oid });

        return {
          name,
          isCurrent: name === currentBranch,
          lastCommitHash: oid.substring(0, 7),
          lastCommitDate: new Date(
            commit.author.timestamp * 1000
          ).toISOString(),
          lastCommitMessage: commit.message.split("\n")[0],
        };
      } catch {
        return {
          name,
          isCurrent: name === currentBranch,
          lastCommitHash: "",
          lastCommitDate: "",
          lastCommitMessage: "",
        };
      }
    })
  );

  // Sort by date descending
  branches.sort(
    (a, b) =>
      new Date(b.lastCommitDate).getTime() -
      new Date(a.lastCommitDate).getTime()
  );

  return branches;
}

// ---------------------------------------------------------------------------
// Tags
// ---------------------------------------------------------------------------

export async function getTags(repoId: string): Promise<Tag[]> {
  const { fs } = getRef(repoId);

  const tagNames = await git.listTags({ fs, dir: DIR });

  // Resolve all tags in parallel for performance
  const tags = await Promise.all(
    tagNames.map(async (name): Promise<Tag> => {
      try {
        const oid = await git.resolveRef({ fs, dir: DIR, ref: `refs/tags/${name}` });

        let message = "";
        let date = "";
        let hash = oid;
        try {
          const { tag } = await git.readTag({ fs, dir: DIR, oid });
          message = tag.message || "";
          hash = tag.object;
          if (tag.tagger) {
            date = new Date(tag.tagger.timestamp * 1000).toISOString();
          }
        } catch {
          // Lightweight tag — read the commit it points to
          try {
            const { commit } = await git.readCommit({ fs, dir: DIR, oid });
            date = new Date(commit.author.timestamp * 1000).toISOString();
            message = commit.message.split("\n")[0];
          } catch {
            // ignore
          }
        }

        return {
          name,
          hash: hash.substring(0, 7),
          date,
          message: message.split("\n")[0],
        };
      } catch {
        return { name, hash: "", date: "", message: "" };
      }
    })
  );

  // Sort by date descending
  tags.sort(
    (a, b) =>
      new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  return tags;
}

// ---------------------------------------------------------------------------
// Search
// ---------------------------------------------------------------------------

export async function searchFiles(
  repoId: string,
  branch: string,
  query: string
): Promise<{ path: string; score: number }[]> {
  const { fs } = getRef(repoId);

  const oid = await git.resolveRef({ fs, dir: DIR, ref: branch });
  const allFiles = await listAllFiles(fs, oid);

  const scored: { path: string; score: number }[] = [];
  for (const filePath of allFiles) {
    const score = fuzzyScore(filePath, query);
    if (score > 0) scored.push({ path: filePath, score });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 50);
}

export interface TextSearchResult {
  path: string;
  lineNumber: number;
  match: string;
  contextBefore: string[];
  contextAfter: string[];
}

export async function searchText(
  repoId: string,
  branch: string,
  query: string,
  options: { regex?: boolean } = {}
): Promise<TextSearchResult[]> {
  const { fs } = getRef(repoId);

  const oid = await git.resolveRef({ fs, dir: DIR, ref: branch });
  const allFiles = await listAllFiles(fs, oid);
  const results: TextSearchResult[] = [];

  const pattern = options.regex ? new RegExp(query, "i") : null;
  const lowerQuery = query.toLowerCase();

  for (const filePath of allFiles) {
    if (results.length >= 100) break;

    try {
      const blobOid = await resolveFilePath(fs, oid, filePath);
      const { blob } = await git.readBlob({ fs, dir: DIR, oid: blobOid });

      // Skip binary files
      if (blob.some((b) => b === 0)) continue;

      const content = new TextDecoder().decode(blob);
      const lines = content.split("\n");
      let matchCount = 0;

      for (let i = 0; i < lines.length; i++) {
        if (matchCount >= 5) break; // max 5 matches per file

        const matched = pattern
          ? pattern.test(lines[i])
          : lines[i].toLowerCase().includes(lowerQuery);

        if (matched) {
          results.push({
            path: filePath,
            lineNumber: i + 1,
            match: lines[i],
            contextBefore: lines.slice(Math.max(0, i - 2), i),
            contextAfter: lines.slice(i + 1, i + 3),
          });
          matchCount++;
          if (results.length >= 100) break;
        }
      }
    } catch {
      // skip unreadable files
    }
  }

  return results;
}

export async function searchCommits(
  repoId: string,
  branch: string,
  query: string
): Promise<Commit[]> {
  const { fs } = getRef(repoId);

  const entries = await git.log({ fs, dir: DIR, ref: branch, depth: 500 });
  const lowerQuery = query.toLowerCase();

  return entries
    .filter((e) => e.commit.message.toLowerCase().includes(lowerQuery))
    .slice(0, 50)
    .map((entry) => ({
      hash: entry.oid,
      shortHash: entry.oid.substring(0, 7),
      author: entry.commit.author.name,
      email: entry.commit.author.email,
      date: new Date(entry.commit.author.timestamp * 1000).toISOString(),
      message: entry.commit.message.split("\n")[0],
    }));
}

// ---------------------------------------------------------------------------
// Insights
// ---------------------------------------------------------------------------

export async function getCommitActivity(
  repoId: string,
  branch: string
): Promise<{ date: string; count: number }[]> {
  const { fs } = getRef(repoId);

  const entries = await git.log({ fs, dir: DIR, ref: branch, depth: 1000 });
  const dayCounts: Record<string, number> = {};

  for (const entry of entries) {
    const date = new Date(entry.commit.author.timestamp * 1000);
    const key = date.toISOString().split("T")[0];
    dayCounts[key] = (dayCounts[key] || 0) + 1;
  }

  const weekCounts: Record<string, number> = {};
  const now = new Date();
  for (const [dateStr, count] of Object.entries(dayCounts)) {
    const d = new Date(dateStr);
    const diffDays = Math.floor(
      (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diffDays > 365) continue;
    const weekStart = new Date(d);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    const weekKey = weekStart.toISOString().split("T")[0];
    weekCounts[weekKey] = (weekCounts[weekKey] || 0) + count;
  }

  return Object.entries(weekCounts)
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export async function getContributors(
  repoId: string,
  branch: string
): Promise<{ name: string; email: string; commits: number }[]> {
  const { fs } = getRef(repoId);

  const entries = await git.log({ fs, dir: DIR, ref: branch, depth: 1000 });
  const map: Record<string, { name: string; email: string; commits: number }> =
    {};

  for (const entry of entries) {
    // Skip merge commits
    if (entry.commit.parent.length > 1) continue;
    const key = entry.commit.author.email;
    if (!map[key]) {
      map[key] = {
        name: entry.commit.author.name,
        email: entry.commit.author.email,
        commits: 0,
      };
    }
    map[key].commits++;
  }

  return Object.values(map)
    .sort((a, b) => b.commits - a.commits)
    .slice(0, 20);
}

export async function getFileChurn(
  repoId: string,
  branch: string
): Promise<{ path: string; changeCount: number }[]> {
  const { fs } = getRef(repoId);

  const entries = await git.log({ fs, dir: DIR, ref: branch, depth: 500 });
  const fileCounts: Record<string, number> = {};

  for (let i = 0; i < entries.length - 1; i++) {
    try {
      const changes = await compareTreesFlat(
        fs,
        entries[i + 1].oid,
        entries[i].oid
      );
      for (const change of changes) {
        fileCounts[change.path] = (fileCounts[change.path] || 0) + 1;
      }
    } catch {
      // skip
    }
  }

  return Object.entries(fileCounts)
    .map(([path, changeCount]) => ({ path, changeCount }))
    .sort((a, b) => b.changeCount - a.changeCount)
    .slice(0, 30);
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function resolveFilePath(
  fs: FsAdapter,
  commitOid: string,
  filePath: string
): Promise<string> {
  const { commit } = await git.readCommit({ fs, dir: DIR, oid: commitOid });
  const treeOid = commit.tree;
  return resolvePathInTree(fs, treeOid, filePath);
}

async function resolvePathInTree(
  fs: FsAdapter,
  treeOid: string,
  filePath: string
): Promise<string> {
  const parts = filePath.split("/").filter(Boolean);
  let currentTree = treeOid;

  for (let i = 0; i < parts.length; i++) {
    const { tree } = await git.readTree({ fs, dir: DIR, oid: currentTree });
    const entry = tree.find((e) => e.path === parts[i]);
    if (!entry) throw new Error(`File not found: ${filePath}`);

    if (i === parts.length - 1) {
      return entry.oid;
    }
    if (entry.type !== "tree") {
      throw new Error(`Not a directory: ${parts.slice(0, i + 1).join("/")}`);
    }
    currentTree = entry.oid;
  }

  throw new Error(`File not found: ${filePath}`);
}

async function listAllFiles(
  fs: FsAdapter,
  commitOid: string,
  prefix = ""
): Promise<string[]> {
  const { commit } = await git.readCommit({ fs, dir: DIR, oid: commitOid });
  return listFilesInTree(fs, commit.tree, prefix);
}

async function listFilesInTree(
  fs: FsAdapter,
  treeOid: string,
  prefix: string
): Promise<string[]> {
  const { tree } = await git.readTree({ fs, dir: DIR, oid: treeOid });
  const files: string[] = [];

  for (const entry of tree) {
    const fullPath = prefix ? `${prefix}/${entry.path}` : entry.path;
    if (entry.type === "blob") {
      files.push(fullPath);
    } else if (entry.type === "tree") {
      const sub = await listFilesInTree(fs, entry.oid, fullPath);
      files.push(...sub);
    }
  }

  return files;
}

async function compareTreesFlat(
  fs: FsAdapter,
  oldOid: string,
  newOid: string
): Promise<CommitFile[]> {
  const { commit: oldCommit } = await git.readCommit({
    fs,
    dir: DIR,
    oid: oldOid,
  });
  const { commit: newCommit } = await git.readCommit({
    fs,
    dir: DIR,
    oid: newOid,
  });

  const oldFiles = await flattenTree(fs, oldCommit.tree, "");
  const newFiles = await flattenTree(fs, newCommit.tree, "");

  const oldMap = new Map(oldFiles.map((f) => [f.path, f.oid]));
  const newMap = new Map(newFiles.map((f) => [f.path, f.oid]));

  const changes: CommitFile[] = [];

  // Added or modified
  for (const [path, oid] of newMap) {
    const oldOid = oldMap.get(path);
    if (!oldOid) {
      changes.push({ path, status: "added", additions: 0, deletions: 0 });
    } else if (oldOid !== oid) {
      changes.push({ path, status: "modified", additions: 0, deletions: 0 });
    }
  }

  // Deleted
  for (const [path] of oldMap) {
    if (!newMap.has(path)) {
      changes.push({ path, status: "deleted", additions: 0, deletions: 0 });
    }
  }

  return changes;
}

async function flattenTree(
  fs: FsAdapter,
  treeOid: string,
  prefix: string
): Promise<{ path: string; oid: string }[]> {
  const { tree } = await git.readTree({ fs, dir: DIR, oid: treeOid });
  const result: { path: string; oid: string }[] = [];

  for (const entry of tree) {
    const fullPath = prefix ? `${prefix}/${entry.path}` : entry.path;
    if (entry.type === "blob") {
      result.push({ path: fullPath, oid: entry.oid });
    } else if (entry.type === "tree") {
      const sub = await flattenTree(fs, entry.oid, fullPath);
      result.push(...sub);
    }
  }

  return result;
}

function fuzzyScore(filePath: string, query: string): number {
  const lowerPath = filePath.toLowerCase();
  const lowerQuery = query.toLowerCase().replace(/\s+/g, "");

  if (!lowerQuery) return 0;

  if (lowerPath.includes(lowerQuery)) {
    const fileName = filePath.split("/").pop() || filePath;
    const lowerFileName = fileName.toLowerCase();
    if (lowerFileName === lowerQuery) return 1000;
    if (lowerFileName.startsWith(lowerQuery)) return 900;
    if (lowerFileName.includes(lowerQuery)) return 800;
    return 600;
  }

  let qi = 0;
  let score = 0;
  let consecutive = 0;
  let prevMatchIdx = -2;

  for (let pi = 0; pi < lowerPath.length && qi < lowerQuery.length; pi++) {
    if (lowerPath[pi] === lowerQuery[qi]) {
      qi++;
      if (pi === prevMatchIdx + 1) {
        consecutive++;
        score += 5 + consecutive * 3;
      } else {
        consecutive = 0;
        score += 5;
      }
      if (pi === 0 || "/.-_".includes(lowerPath[pi - 1])) score += 10;
      if (filePath[pi] !== lowerPath[pi]) score += 5;
      prevMatchIdx = pi;
    }
  }

  if (qi < lowerQuery.length) return 0;
  score -= filePath.length * 0.5;
  return Math.max(score, 1);
}

function detectLanguage(ext: string): string {
  const map: Record<string, string> = {
    ts: "typescript",
    tsx: "typescriptreact",
    js: "javascript",
    jsx: "javascriptreact",
    py: "python",
    rb: "ruby",
    go: "go",
    rs: "rust",
    java: "java",
    kt: "kotlin",
    swift: "swift",
    c: "c",
    cpp: "cpp",
    h: "c",
    hpp: "cpp",
    cs: "csharp",
    php: "php",
    sh: "shellscript",
    bash: "shellscript",
    zsh: "shellscript",
    json: "json",
    yaml: "yaml",
    yml: "yaml",
    toml: "toml",
    xml: "xml",
    html: "html",
    css: "css",
    scss: "scss",
    less: "less",
    md: "markdown",
    sql: "sql",
    graphql: "graphql",
    dockerfile: "dockerfile",
    makefile: "makefile",
    lua: "lua",
    r: "r",
    dart: "dart",
    vue: "vue",
    svelte: "svelte",
  };
  return map[ext.toLowerCase()] || "plaintext";
}
