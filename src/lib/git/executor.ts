import { execFile } from "child_process";
import { promisify } from "util";
import path from "path";
import fs from "fs";

const execFileAsync = promisify(execFile);

const ALLOWED_SUBCOMMANDS = [
  "ls-tree",
  "show",
  "blame",
  "diff",
  "log",
  "branch",
  "tag",
  "rev-parse",
  "ls-files",
  "shortlog",
  "cat-file",
  "diff-tree",
  "name-rev",
  "grep",
];

const SAFE_REF_PATTERN = /^[a-zA-Z0-9._\-/^~:]+$/;
const SAFE_PATH_PATTERN = /^[a-zA-Z0-9._\-/ @()[\]{}#+,;=!]+$/;
const COMMIT_HASH_PATTERN = /^[a-f0-9]{4,40}$/;

const MAX_BUFFER = 50 * 1024 * 1024; // 50MB
const TIMEOUT = 30_000; // 30 seconds

export class GitExecutionError extends Error {
  constructor(
    message: string,
    public readonly exitCode?: number,
    public readonly stderr?: string
  ) {
    super(message);
    this.name = "GitExecutionError";
  }
}

export function validateRepoPath(repoPath: string): string {
  const resolved = path.resolve(repoPath);
  if (!fs.existsSync(resolved)) {
    throw new GitExecutionError(`Repository path does not exist: ${resolved}`);
  }
  const gitDir = path.join(resolved, ".git");
  if (!fs.existsSync(gitDir)) {
    throw new GitExecutionError(`Not a git repository: ${resolved}`);
  }
  return resolved;
}

export function validateRef(ref: string): string {
  if (!ref || ref.length > 256) {
    throw new GitExecutionError(`Invalid ref: ${ref}`);
  }
  if (!SAFE_REF_PATTERN.test(ref)) {
    throw new GitExecutionError(`Unsafe ref name: ${ref}`);
  }
  return ref;
}

export function validateFilePath(filePath: string): string {
  if (filePath.includes("..")) {
    throw new GitExecutionError(`Path traversal detected: ${filePath}`);
  }
  if (filePath.startsWith("/")) {
    throw new GitExecutionError(`Absolute paths not allowed: ${filePath}`);
  }
  if (filePath && !SAFE_PATH_PATTERN.test(filePath)) {
    throw new GitExecutionError(`Unsafe file path: ${filePath}`);
  }
  return filePath;
}

export function validateCommitHash(hash: string): string {
  if (!COMMIT_HASH_PATTERN.test(hash)) {
    throw new GitExecutionError(`Invalid commit hash: ${hash}`);
  }
  return hash;
}

export async function executeGit(
  repoPath: string,
  args: string[]
): Promise<string> {
  const resolvedPath = validateRepoPath(repoPath);

  if (args.length === 0) {
    throw new GitExecutionError("No git arguments provided");
  }

  const subcommand = args[0];
  if (!ALLOWED_SUBCOMMANDS.includes(subcommand)) {
    throw new GitExecutionError(`Git subcommand not allowed: ${subcommand}`);
  }

  try {
    const { stdout } = await execFileAsync("git", args, {
      cwd: resolvedPath,
      maxBuffer: MAX_BUFFER,
      timeout: TIMEOUT,
    });
    return stdout;
  } catch (error: unknown) {
    const err = error as { code?: number; stderr?: string; message?: string };
    throw new GitExecutionError(
      `Git command failed: git ${args.join(" ")}`,
      err.code,
      err.stderr || err.message
    );
  }
}
