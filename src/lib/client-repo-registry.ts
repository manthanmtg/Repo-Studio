/**
 * Client-side repository registry.
 *
 * Stores repo metadata in localStorage and FileSystemDirectoryHandles in IndexedDB.
 * Handles are re-verified for permission on each session.
 */

import type { Repository } from "@/types/repo";
import { registerRepo, validateRepo, getDefaultBranch } from "@/lib/git/client-service";

const STORAGE_KEY = "repostudio-repos";
const IDB_NAME = "repostudio";
const IDB_STORE = "handles";

// ---------------------------------------------------------------------------
// IndexedDB helpers for FileSystemDirectoryHandle persistence
// ---------------------------------------------------------------------------

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveHandle(
  repoId: string,
  handle: FileSystemDirectoryHandle
): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, "readwrite");
    tx.objectStore(IDB_STORE).put(handle, repoId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function loadHandle(
  repoId: string
): Promise<FileSystemDirectoryHandle | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, "readonly");
    const req = tx.objectStore(IDB_STORE).get(repoId);
    req.onsuccess = () => resolve(req.result ?? null);
    req.onerror = () => reject(req.error);
  });
}

async function deleteHandle(repoId: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, "readwrite");
    tx.objectStore(IDB_STORE).delete(repoId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// ---------------------------------------------------------------------------
// localStorage helpers for repo metadata
// ---------------------------------------------------------------------------

function readMeta(): Repository[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeMeta(repos: Repository[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(repos));
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

function generateId(name: string): string {
  const rand = Math.random().toString(36).substring(2, 10);
  return `${name}-${rand}`;
}

export function getRepos(): Repository[] {
  return readMeta();
}

export function getRepoById(repoId: string): Repository | undefined {
  return readMeta().find((r) => r.id === repoId);
}

/**
 * Add a repository by selecting a directory via the File System Access API.
 * Returns the repository metadata after validation.
 */
export async function addRepoFromHandle(
  handle: FileSystemDirectoryHandle
): Promise<Repository> {
  console.log("[RepoStudio] addRepoFromHandle: validating", handle.name);
  const valid = await validateRepo(handle);
  if (!valid) {
    throw new Error(
      `"${handle.name}" is not a valid Git repository (no .git directory found).`
    );
  }
  console.log("[RepoStudio] addRepoFromHandle: validated OK");

  const existing = readMeta();
  const duplicate = existing.find((r) => r.name === handle.name);
  if (duplicate) {
    console.log("[RepoStudio] addRepoFromHandle: found duplicate, re-registering", duplicate.id);
    registerRepo(duplicate.id, handle);
    saveHandle(duplicate.id, handle).catch(() => {});
    return duplicate;
  }

  const id = generateId(handle.name);
  console.log("[RepoStudio] addRepoFromHandle: new repo id =", id);
  registerRepo(id, handle);

  const defaultBranch = await getDefaultBranch(id);
  console.log("[RepoStudio] addRepoFromHandle: defaultBranch =", defaultBranch);

  const repo: Repository = {
    id,
    name: handle.name,
    path: handle.name, // In browser mode, we don't have the full path
    defaultBranch,
  };

  existing.push(repo);
  writeMeta(existing);
  // Save handle to IndexedDB in background (don't block)
  saveHandle(id, handle).catch((err) =>
    console.warn("[RepoStudio] Failed to persist handle to IndexedDB:", err)
  );

  console.log("[RepoStudio] addRepoFromHandle: done, returning repo", repo);
  return repo;
}

export async function removeRepo(repoId: string): Promise<boolean> {
  const repos = readMeta();
  const filtered = repos.filter((r) => r.id !== repoId);
  if (filtered.length === repos.length) return false;
  writeMeta(filtered);
  await deleteHandle(repoId);
  return true;
}

/**
 * Re-activate a previously added repo by loading its handle from IndexedDB
 * and requesting permission. Returns true if successful.
 */
export async function reactivateRepo(repoId: string): Promise<boolean> {
  const handle = await loadHandle(repoId);
  if (!handle) return false;

  // Request read permission
  const opts = { mode: "read" as const };
  let permission = await (handle as any).queryPermission(opts);
  if (permission !== "granted") {
    permission = await (handle as any).requestPermission(opts);
  }
  if (permission !== "granted") return false;

  registerRepo(repoId, handle);
  return true;
}

/**
 * Try to reactivate all known repos on app start.
 * Returns the list of repos that were successfully reactivated.
 */
export async function reactivateAllRepos(): Promise<Repository[]> {
  const repos = readMeta();
  const active: Repository[] = [];

  for (const repo of repos) {
    try {
      const ok = await reactivateRepo(repo.id);
      if (ok) active.push(repo);
    } catch {
      // Permission denied or handle expired — user will need to re-add
    }
  }

  return active;
}
