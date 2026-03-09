/**
 * Browser-compatible in-memory cache with TTL support.
 * Replaces the server-side LRU cache for client-side usage.
 */

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const MAX_ENTRIES = 500;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const store = new Map<string, CacheEntry<any>>();

function evictExpired(): void {
  const now = Date.now();
  for (const [key, entry] of store) {
    if (entry.expiresAt <= now) store.delete(key);
  }
}

function evictOldest(): void {
  if (store.size <= MAX_ENTRIES) return;
  // Delete the first (oldest-inserted) entry
  const first = store.keys().next().value;
  if (first !== undefined) store.delete(first);
}

export function buildCacheKey(...parts: string[]): string {
  return parts.filter(Boolean).join(":");
}

export function getCached<T>(key: string): T | undefined {
  const entry = store.get(key);
  if (!entry) return undefined;
  if (entry.expiresAt <= Date.now()) {
    store.delete(key);
    return undefined;
  }
  return entry.value as T;
}

export function setCached<T>(key: string, value: T, ttlMs?: number): void {
  evictExpired();
  evictOldest();
  store.set(key, {
    value,
    expiresAt: Date.now() + (ttlMs || 5 * 60 * 1000),
  });
}

export function invalidateByPrefix(prefix: string): void {
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) store.delete(key);
  }
}

export function invalidateAll(): void {
  store.clear();
}

export async function withCache<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttlMs?: number
): Promise<T> {
  const cached = getCached<T>(key);
  if (cached !== undefined) return cached;

  const result = await fetcher();
  setCached(key, result, ttlMs);
  return result;
}

// Pre-configured TTLs (in ms)
export const CACHE_TTL = {
  TREE: 5 * 60 * 1000,
  BLOB: 5 * 60 * 1000,
  COMMITS: 5 * 60 * 1000,
  BLAME: 10 * 60 * 1000,
  BRANCHES: 2 * 60 * 1000,
  TAGS: 10 * 60 * 1000,
  COMMIT_DETAIL: 30 * 60 * 1000,
} as const;
