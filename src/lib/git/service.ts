import {
  executeGit,
  validateRef,
  validateFilePath,
  validateCommitHash,
  validateRepoPath,
} from "./executor";
import {
  parseTreeOutput,
  parseLogOutput,
  parseBlameOutput,
  parseBranchOutput,
  parseTagOutput,
  parseCommitFiles,
  parseDiffTreeStatus,
} from "./parser";
import type {
  TreeEntry,
  FileContent,
  Commit,
  CommitDetail,
  BlameLine,
  Branch,
  Tag,
} from "@/types/git";

// --- Repository ---

export async function validateRepo(
  repoPath: string
): Promise<{ valid: boolean; path: string }> {
  try {
    const resolved = validateRepoPath(repoPath);
    await executeGit(resolved, ["rev-parse", "--git-dir"]);
    return { valid: true, path: resolved };
  } catch {
    return { valid: false, path: repoPath };
  }
}

export async function getDefaultBranch(repoPath: string): Promise<string> {
  try {
    const output = await executeGit(repoPath, [
      "rev-parse",
      "--abbrev-ref",
      "HEAD",
    ]);
    const branch = output.trim();
    if (branch && branch !== "HEAD") return branch;
  } catch {
    // fallback
  }

  // fallback: check for main or master
  try {
    const branches = await executeGit(repoPath, ["branch", "--list"]);
    if (branches.includes("main")) return "main";
    if (branches.includes("master")) return "master";
  } catch {
    // ignore
  }

  return "main";
}

export async function getCurrentBranch(repoPath: string): Promise<string> {
  const output = await executeGit(repoPath, [
    "rev-parse",
    "--abbrev-ref",
    "HEAD",
  ]);
  return output.trim();
}

// --- File Tree ---

export async function getTree(
  repoPath: string,
  branch: string,
  treePath: string = ""
): Promise<TreeEntry[]> {
  validateRef(branch);
  if (treePath) validateFilePath(treePath);

  const ref = treePath ? `${branch}:${treePath}` : branch;
  const output = await executeGit(repoPath, ["ls-tree", "-l", ref]);
  const entries = parseTreeOutput(output);

  // prefix paths if in subdirectory
  if (treePath) {
    return entries.map((e) => ({
      ...e,
      path: `${treePath}/${e.name}`,
    }));
  }

  return entries;
}

// --- File Content ---

export async function getFileContent(
  repoPath: string,
  branch: string,
  filePath: string
): Promise<FileContent> {
  validateRef(branch);
  validateFilePath(filePath);

  const ref = `${branch}:${filePath}`;
  const output = await executeGit(repoPath, ["show", ref]);

  const isBinary = output.includes("\0");
  const ext = filePath.split(".").pop() || "";
  const language = detectLanguage(ext);

  return {
    content: isBinary ? "" : output,
    size: Buffer.byteLength(output, "utf-8"),
    language,
    isBinary,
  };
}

// --- Blame ---

export async function getBlame(
  repoPath: string,
  branch: string,
  filePath: string
): Promise<BlameLine[]> {
  validateRef(branch);
  validateFilePath(filePath);

  const output = await executeGit(repoPath, [
    "blame",
    "--line-porcelain",
    branch,
    "--",
    filePath,
  ]);
  return parseBlameOutput(output);
}

// --- Commits ---

export async function getCommits(
  repoPath: string,
  branch: string,
  options: {
    page?: number;
    limit?: number;
    author?: string;
    path?: string;
  } = {}
): Promise<{ commits: Commit[]; hasMore: boolean }> {
  validateRef(branch);
  if (options.path) validateFilePath(options.path);

  const limit = options.limit || 50;
  const skip = ((options.page || 1) - 1) * limit;

  const args = [
    "log",
    `--pretty=format:%H|%h|%an|%ae|%at|%s`,
    `-n`,
    String(limit + 1), // fetch one extra to check hasMore
    `--skip`,
    String(skip),
    branch,
  ];

  if (options.author) {
    args.push(`--author=${options.author}`);
  }

  if (options.path) {
    args.push("--", options.path);
  }

  const output = await executeGit(repoPath, args);
  const commits = parseLogOutput(output);

  const hasMore = commits.length > limit;
  if (hasMore) commits.pop();

  return { commits, hasMore };
}

// --- Commit Detail ---

export async function getCommitDetail(
  repoPath: string,
  hash: string
): Promise<CommitDetail> {
  validateCommitHash(hash);

  // Get commit metadata
  const metaOutput = await executeGit(repoPath, [
    "log",
    "-1",
    `--pretty=format:%H|%h|%an|%ae|%at|%s%n%P%n%b`,
    hash,
  ]);

  const metaLines = metaOutput.split("\n");
  const mainLine = metaLines[0];
  const parts = mainLine.split("|");
  const parents = metaLines[1] ? metaLines[1].trim().split(" ") : [];
  const body = metaLines.slice(2).join("\n").trim();

  // Get changed files with stats
  const numstatOutput = await executeGit(repoPath, [
    "diff-tree",
    "--no-commit-id",
    "--numstat",
    "-r",
    hash,
  ]);
  const files = parseCommitFiles(numstatOutput);

  // Get file statuses
  const statusOutput = await executeGit(repoPath, [
    "diff-tree",
    "--no-commit-id",
    "--name-status",
    "-r",
    hash,
  ]);
  const statuses = parseDiffTreeStatus(statusOutput);

  // Merge status info into files
  for (const file of files) {
    const statusEntry = statuses.find((s) => s.path === file.path);
    if (statusEntry) file.status = statusEntry.status;
  }

  return {
    hash: parts[0],
    shortHash: parts[1],
    author: parts[2],
    email: parts[3],
    date: new Date(parseInt(parts[4], 10) * 1000).toISOString(),
    message: parts.slice(5).join("|"),
    parents,
    body,
    files,
  };
}

// --- Diff ---

export async function getFileDiff(
  repoPath: string,
  hash: string,
  filePath: string
): Promise<{ oldContent: string; newContent: string; patch: string }> {
  validateCommitHash(hash);
  validateFilePath(filePath);

  let oldContent = "";
  try {
    oldContent = await executeGit(repoPath, ["show", `${hash}^:${filePath}`]);
  } catch {
    // file didn't exist in parent (new file)
  }

  let newContent = "";
  try {
    newContent = await executeGit(repoPath, ["show", `${hash}:${filePath}`]);
  } catch {
    // file was deleted in this commit
  }

  let patch = "";
  try {
    patch = await executeGit(repoPath, [
      "diff",
      `${hash}^`,
      hash,
      "--",
      filePath,
    ]);
  } catch {
    // initial commit has no parent
    try {
      patch = await executeGit(repoPath, [
        "diff",
        "--no-index",
        "/dev/null",
        filePath,
      ]);
    } catch {
      // ignore
    }
  }

  return { oldContent, newContent, patch };
}

// --- Compare ---

export async function compareBranches(
  repoPath: string,
  base: string,
  head: string
): Promise<{
  files: { path: string; status: string; additions: number; deletions: number; patch: string }[];
  stats: { additions: number; deletions: number; filesChanged: number };
}> {
  validateRef(base);
  validateRef(head);

  // Get diff stat
  const numstatOutput = await executeGit(repoPath, [
    "diff",
    "--numstat",
    `${base}...${head}`,
  ]);

  const nameStatusOutput = await executeGit(repoPath, [
    "diff",
    "--name-status",
    `${base}...${head}`,
  ]);

  const statuses = parseDiffTreeStatus(nameStatusOutput);
  const numstatLines = numstatOutput.trim().split("\n").filter(Boolean);

  const files: { path: string; status: string; additions: number; deletions: number; patch: string }[] = [];
  let totalAdditions = 0;
  let totalDeletions = 0;

  for (const line of numstatLines) {
    const [add, del, filePath] = line.split("\t");
    const additions = add === "-" ? 0 : parseInt(add, 10);
    const deletions = del === "-" ? 0 : parseInt(del, 10);
    const statusEntry = statuses.find((s) => s.path === filePath);

    files.push({
      path: filePath,
      status: statusEntry?.status || "modified",
      additions,
      deletions,
      patch: "",
    });

    totalAdditions += additions;
    totalDeletions += deletions;
  }

  return {
    files,
    stats: {
      additions: totalAdditions,
      deletions: totalDeletions,
      filesChanged: files.length,
    },
  };
}

// --- Branches ---

export async function getBranches(repoPath: string): Promise<Branch[]> {
  const output = await executeGit(repoPath, [
    "branch",
    "--sort=-committerdate",
    `--format=%(refname:short)|%(objectname:short)|%(committerdate:iso)|%(subject)`,
  ]);

  const branches = parseBranchOutput(output);

  // Mark current branch
  try {
    const current = await getCurrentBranch(repoPath);
    for (const branch of branches) {
      branch.isCurrent = branch.name === current;
    }
  } catch {
    // ignore
  }

  return branches;
}

// --- Tags ---

export async function getTags(repoPath: string): Promise<Tag[]> {
  const output = await executeGit(repoPath, [
    "tag",
    "--sort=-creatordate",
    `--format=%(refname:short)|%(objectname:short)|%(creatordate:iso)|%(subject)`,
  ]);

  return parseTagOutput(output);
}

// --- Search ---

export async function searchFiles(
  repoPath: string,
  branch: string,
  query: string
): Promise<{ path: string; score: number }[]> {
  validateRef(branch);

  const output = await executeGit(repoPath, [
    "ls-tree",
    "-r",
    "--name-only",
    branch,
  ]);

  const allFiles = output.trim().split("\n").filter(Boolean);
  const scored: { path: string; score: number }[] = [];

  for (const filePath of allFiles) {
    const score = fuzzyScore(filePath, query);
    if (score > 0) {
      scored.push({ path: filePath, score });
    }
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
  repoPath: string,
  branch: string,
  query: string,
  options: { regex?: boolean } = {}
): Promise<TextSearchResult[]> {
  validateRef(branch);

  try {
    const args = [
      "grep",
      "-n",
      "-I",
      "--max-count=5",
      "-C",
      "2",
    ];

    if (options.regex) {
      args.push("-E");
    } else {
      args.push("-F");
    }

    args.push("-e", query, branch);

    const output = await executeGit(repoPath, args);
    return parseGrepWithContext(output);
  } catch {
    // git grep returns exit code 1 when no matches
    return [];
  }
}

function parseGrepWithContext(output: string): TextSearchResult[] {
  const results: TextSearchResult[] = [];
  const blocks = output.split("--\n");

  for (const block of blocks) {
    const lines = block.trim().split("\n").filter(Boolean);
    const contextBefore: string[] = [];
    const contextAfter: string[] = [];
    let matchLine: { path: string; lineNumber: number; match: string } | null = null;
    let pastMatch = false;

    for (const line of lines) {
      // Lines look like: branch:path:lineNum:content (match) or branch:path-lineNum-content (context)
      // First strip the branch prefix
      const colonIdx = line.indexOf(":");
      if (colonIdx === -1) continue;
      const rest = line.substring(colonIdx + 1);

      // Determine if this is a match line (:) or context line (-)
      // Match lines: path:lineNum:content
      // Context lines: path-lineNum-content
      const matchParse = parseGrepLine(rest, ":");
      const ctxParse = parseGrepLine(rest, "-");

      if (matchParse && !matchLine) {
        matchLine = matchParse;
        pastMatch = true;
      } else if (ctxParse) {
        if (!pastMatch) {
          contextBefore.push(ctxParse.match);
        } else {
          contextAfter.push(ctxParse.match);
        }
      } else if (matchParse && matchLine) {
        // Another match in the same block — flush previous
        results.push({
          ...matchLine,
          contextBefore: [...contextBefore],
          contextAfter: [],
        });
        matchLine = matchParse;
        contextBefore.length = 0;
      }
    }

    if (matchLine) {
      results.push({
        ...matchLine,
        contextBefore,
        contextAfter,
      });
    }

    if (results.length >= 100) break;
  }

  return results;
}

function parseGrepLine(
  rest: string,
  separator: string
): { path: string; lineNumber: number; match: string } | null {
  // Find the pattern: path<sep>lineNum<sep>content
  // The path may contain the separator, so we need to find the line number pattern
  // Strategy: try to find a separator followed by digits followed by another separator
  const regex = separator === ":"
    ? /^(.+?):(\d+):(.*)$/
    : /^(.+?)-(\d+)-(.*)$/;
  const m = rest.match(regex);
  if (!m) return null;
  return {
    path: m[1],
    lineNumber: parseInt(m[2], 10),
    match: m[3],
  };
}

function fuzzyScore(filePath: string, query: string): number {
  const lowerPath = filePath.toLowerCase();
  // Strip spaces so "security filt" matches "SecurityFilter"
  const lowerQuery = query.toLowerCase().replace(/\s+/g, "");

  if (!lowerQuery) return 0;

  // Exact substring match — highest base score
  if (lowerPath.includes(lowerQuery)) {
    const fileName = filePath.split("/").pop() || filePath;
    const lowerFileName = fileName.toLowerCase();

    // Filename exact match is best
    if (lowerFileName === lowerQuery) return 1000;
    // Filename starts with query
    if (lowerFileName.startsWith(lowerQuery)) return 900;
    // Filename contains query
    if (lowerFileName.includes(lowerQuery)) return 800;
    // Path contains query
    return 600;
  }

  // Fuzzy character-by-character match
  let qi = 0;
  let score = 0;
  let consecutive = 0;
  let prevMatchIdx = -2;

  for (let pi = 0; pi < lowerPath.length && qi < lowerQuery.length; pi++) {
    if (lowerPath[pi] === lowerQuery[qi]) {
      qi++;
      // Bonus for consecutive matches
      if (pi === prevMatchIdx + 1) {
        consecutive++;
        score += 5 + consecutive * 3;
      } else {
        consecutive = 0;
        score += 5;
      }
      // Bonus for matching at word boundaries (after / . - _)
      if (pi === 0 || "/.-_".includes(lowerPath[pi - 1])) {
        score += 10;
      }
      // Bonus for matching uppercase (camelCase boundaries)
      if (filePath[pi] !== lowerPath[pi]) {
        score += 5;
      }
      prevMatchIdx = pi;
    }
  }

  // All query chars must match
  if (qi < lowerQuery.length) return 0;

  // Penalize long paths
  score -= filePath.length * 0.5;

  return Math.max(score, 1);
}

export async function searchCommits(
  repoPath: string,
  branch: string,
  query: string
): Promise<Commit[]> {
  validateRef(branch);

  const output = await executeGit(repoPath, [
    "log",
    `--pretty=format:%H|%h|%an|%ae|%at|%s`,
    "-n",
    "50",
    `--grep=${query}`,
    "--regexp-ignore-case",
    branch,
  ]);

  return parseLogOutput(output);
}

// --- Insights ---

export async function getCommitActivity(
  repoPath: string,
  branch: string
): Promise<{ date: string; count: number }[]> {
  validateRef(branch);

  const output = await executeGit(repoPath, [
    "log",
    `--pretty=format:%at`,
    "-n",
    "1000",
    branch,
  ]);

  const timestamps = output.trim().split("\n").filter(Boolean);
  const dayCounts: Record<string, number> = {};

  for (const ts of timestamps) {
    const date = new Date(parseInt(ts, 10) * 1000);
    const key = date.toISOString().split("T")[0];
    dayCounts[key] = (dayCounts[key] || 0) + 1;
  }

  // Get last 52 weeks of data, grouped by week
  const weekCounts: Record<string, number> = {};
  const now = new Date();
  for (const [dateStr, count] of Object.entries(dayCounts)) {
    const d = new Date(dateStr);
    const diffDays = Math.floor((now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays > 365) continue;
    // Group by week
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
  repoPath: string,
  branch: string
): Promise<{ name: string; email: string; commits: number }[]> {
  validateRef(branch);

  const output = await executeGit(repoPath, [
    "shortlog",
    "-sne",
    "--no-merges",
    branch,
  ]);

  const results: { name: string; email: string; commits: number }[] = [];
  const lines = output.trim().split("\n").filter(Boolean);

  for (const line of lines) {
    const match = line.trim().match(/^(\d+)\t(.+?)\s+<(.+?)>$/);
    if (match) {
      results.push({
        commits: parseInt(match[1], 10),
        name: match[2].trim(),
        email: match[3].trim(),
      });
    }
  }

  return results.sort((a, b) => b.commits - a.commits).slice(0, 20);
}

export async function getFileChurn(
  repoPath: string,
  branch: string
): Promise<{ path: string; changeCount: number }[]> {
  validateRef(branch);

  const output = await executeGit(repoPath, [
    "log",
    "--pretty=format:",
    "--name-only",
    "-n",
    "500",
    branch,
  ]);

  const fileCounts: Record<string, number> = {};
  const lines = output.trim().split("\n").filter(Boolean);

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed) {
      fileCounts[trimmed] = (fileCounts[trimmed] || 0) + 1;
    }
  }

  return Object.entries(fileCounts)
    .map(([path, changeCount]) => ({ path, changeCount }))
    .sort((a, b) => b.changeCount - a.changeCount)
    .slice(0, 30);
}

// --- Helpers ---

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
