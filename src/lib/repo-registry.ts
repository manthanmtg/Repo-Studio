import fs from "fs";
import path from "path";
import os from "os";
import { validateRepoPath } from "./git/executor";
import { getDefaultBranch } from "./git/service";
import type { Repository } from "@/types/repo";

const CONFIG_DIR = path.join(os.homedir(), ".repostudio");
const REPOS_FILE = path.join(CONFIG_DIR, "repos.json");

function ensureConfigDir(): void {
  if (!fs.existsSync(CONFIG_DIR)) {
    fs.mkdirSync(CONFIG_DIR, { recursive: true });
  }
}

function generateId(repoPath: string): string {
  const name = path.basename(repoPath);
  const hash = Buffer.from(repoPath).toString("base64url").slice(0, 8);
  return `${name}-${hash}`;
}

export function getRepos(): Repository[] {
  ensureConfigDir();

  if (!fs.existsSync(REPOS_FILE)) {
    return [];
  }

  try {
    const data = fs.readFileSync(REPOS_FILE, "utf-8");
    return JSON.parse(data) as Repository[];
  } catch {
    return [];
  }
}

function saveRepos(repos: Repository[]): void {
  ensureConfigDir();
  fs.writeFileSync(REPOS_FILE, JSON.stringify(repos, null, 2), "utf-8");
}

export async function addRepo(repoPath: string): Promise<Repository> {
  const resolved = validateRepoPath(repoPath);
  const existing = getRepos();

  // check for duplicate
  const duplicate = existing.find((r) => r.path === resolved);
  if (duplicate) return duplicate;

  const defaultBranch = await getDefaultBranch(resolved);

  const repo: Repository = {
    id: generateId(resolved),
    name: path.basename(resolved),
    path: resolved,
    defaultBranch,
  };

  existing.push(repo);
  saveRepos(existing);

  return repo;
}

export function removeRepo(repoId: string): boolean {
  const repos = getRepos();
  const filtered = repos.filter((r) => r.id !== repoId);

  if (filtered.length === repos.length) return false;

  saveRepos(filtered);
  return true;
}

export function getRepoById(repoId: string): Repository | undefined {
  return getRepos().find((r) => r.id === repoId);
}
