import type {
  TreeEntry,
  Commit,
  BlameLine,
  Branch,
  Tag,
  CommitFile,
} from "@/types/git";

export function parseTreeOutput(output: string): TreeEntry[] {
  if (!output.trim()) return [];

  return output
    .trim()
    .split("\n")
    .map((line) => {
      // format: mode type hash size\tpath
      const tabIndex = line.indexOf("\t");
      if (tabIndex === -1) return null;

      const meta = line.substring(0, tabIndex).split(/\s+/);
      const filePath = line.substring(tabIndex + 1);

      const mode = meta[0];
      const type = meta[1] as "blob" | "tree";
      const hash = meta[2];
      const sizeStr = meta[3];
      const size = sizeStr === "-" ? 0 : parseInt(sizeStr, 10);
      const name = filePath.split("/").pop() || filePath;

      return { name, type, size, path: filePath, mode, hash };
    })
    .filter(Boolean) as TreeEntry[];
}

export function parseLogOutput(output: string): Commit[] {
  if (!output.trim()) return [];

  return output
    .trim()
    .split("\n")
    .map((line) => {
      // format: hash|shortHash|author|email|timestamp|message
      const parts = line.split("|");
      if (parts.length < 6) return null;

      return {
        hash: parts[0],
        shortHash: parts[1],
        author: parts[2],
        email: parts[3],
        date: new Date(parseInt(parts[4], 10) * 1000).toISOString(),
        message: parts.slice(5).join("|"),
      };
    })
    .filter(Boolean) as Commit[];
}

export function parseBlameOutput(output: string): BlameLine[] {
  if (!output.trim()) return [];

  const lines: BlameLine[] = [];
  const chunks = output.split(/^([a-f0-9]{40})\s/m);

  let currentHash = "";
  let currentAuthor = "";
  let currentEmail = "";
  let currentDate = "";
  let currentSummary = "";
  let lineNumber = 0;

  const rawLines = output.split("\n");
  for (const raw of rawLines) {
    if (/^[a-f0-9]{40}\s/.test(raw)) {
      const parts = raw.split(/\s+/);
      currentHash = parts[0];
      lineNumber = parseInt(parts[2] || parts[1], 10);
    } else if (raw.startsWith("author ")) {
      currentAuthor = raw.substring(7);
    } else if (raw.startsWith("author-mail ")) {
      currentEmail = raw.substring(12).replace(/[<>]/g, "");
    } else if (raw.startsWith("author-time ")) {
      currentDate = new Date(
        parseInt(raw.substring(12), 10) * 1000
      ).toISOString();
    } else if (raw.startsWith("summary ")) {
      currentSummary = raw.substring(8);
    } else if (raw.startsWith("\t")) {
      lines.push({
        lineNumber,
        content: raw.substring(1),
        commitHash: currentHash,
        shortHash: currentHash.substring(0, 7),
        author: currentAuthor,
        email: currentEmail,
        date: currentDate,
        summary: currentSummary,
      });
    }
  }

  return lines;
}

export function parseBranchOutput(output: string): Branch[] {
  if (!output.trim()) return [];

  return output
    .trim()
    .split("\n")
    .map((line) => {
      // format: refname|hash|date|subject
      const parts = line.split("|");
      if (parts.length < 4) return null;

      return {
        name: parts[0],
        isCurrent: false, // set externally
        lastCommitHash: parts[1],
        lastCommitDate: parts[2],
        lastCommitMessage: parts.slice(3).join("|"),
      };
    })
    .filter(Boolean) as Branch[];
}

export function parseTagOutput(output: string): Tag[] {
  if (!output.trim()) return [];

  return output
    .trim()
    .split("\n")
    .map((line) => {
      // format: name|hash|date|subject
      const parts = line.split("|");
      if (parts.length < 3) return null;

      return {
        name: parts[0],
        hash: parts[1],
        date: parts[2] || "",
        message: parts.slice(3).join("|") || "",
      };
    })
    .filter(Boolean) as Tag[];
}

export function parseCommitFiles(statOutput: string): CommitFile[] {
  if (!statOutput.trim()) return [];

  const files: CommitFile[] = [];
  const lines = statOutput.trim().split("\n");

  for (const line of lines) {
    // format from --numstat: additions\tdeletions\tpath
    const match = line.match(/^(\d+|-)\t(\d+|-)\t(.+)$/);
    if (match) {
      const additions = match[1] === "-" ? 0 : parseInt(match[1], 10);
      const deletions = match[2] === "-" ? 0 : parseInt(match[2], 10);
      const filePath = match[3];

      let status: CommitFile["status"] = "modified";
      if (additions > 0 && deletions === 0) status = "added";
      if (additions === 0 && deletions > 0) status = "deleted";

      files.push({ path: filePath, status, additions, deletions });
    }
  }

  return files;
}

export function parseDiffTreeStatus(output: string): CommitFile[] {
  if (!output.trim()) return [];

  const files: CommitFile[] = [];
  const lines = output.trim().split("\n");

  for (const line of lines) {
    const match = line.match(/^([AMDRT])\t(.+)$/);
    if (match) {
      const statusChar = match[1];
      const filePath = match[2];

      const statusMap: Record<string, CommitFile["status"]> = {
        A: "added",
        M: "modified",
        D: "deleted",
        R: "renamed",
        T: "modified",
      };

      files.push({
        path: filePath,
        status: statusMap[statusChar] || "modified",
        additions: 0,
        deletions: 0,
      });
    }
  }

  return files;
}
