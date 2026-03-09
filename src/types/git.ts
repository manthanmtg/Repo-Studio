export interface TreeEntry {
  name: string;
  type: "blob" | "tree";
  size: number;
  path: string;
  mode: string;
  hash: string;
}

export interface FileContent {
  content: string;
  size: number;
  language: string;
  isBinary: boolean;
}

export interface Commit {
  hash: string;
  shortHash: string;
  author: string;
  email: string;
  date: string;
  message: string;
}

export interface CommitDetail extends Commit {
  parents: string[];
  body: string;
  files: CommitFile[];
}

export interface CommitFile {
  path: string;
  status: "added" | "modified" | "deleted" | "renamed";
  additions: number;
  deletions: number;
}

export interface BlameLine {
  lineNumber: number;
  content: string;
  commitHash: string;
  shortHash: string;
  author: string;
  email: string;
  date: string;
  summary: string;
}

export interface Branch {
  name: string;
  isCurrent: boolean;
  lastCommitHash: string;
  lastCommitDate: string;
  lastCommitMessage: string;
}

export interface Tag {
  name: string;
  hash: string;
  message: string;
  date: string;
}

export interface DiffResult {
  oldContent: string;
  newContent: string;
  patch: string;
}

export interface DiffFile {
  path: string;
  status: string;
  patch: string;
}

export interface DiffCompare {
  files: DiffFile[];
  stats: {
    additions: number;
    deletions: number;
    filesChanged: number;
  };
}

export interface SearchResult {
  type: "file" | "text" | "commit";
  path?: string;
  match?: string;
  lineNumber?: number;
  commit?: Commit;
}
