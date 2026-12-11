import { connection } from "next/server";

/**
 * Lightweight in-process server query cache with tag-based instant invalidation.
 *
 * Why this exists alongside Next.js Client Router Cache (`staleTimes`):
 * - Prevents repeated round-trips to Neon PostgreSQL when navigating dashboard tabs or
 *   when multiple components read the same dataset within seconds.
 * - Uses `await connection()` so authenticated queries always execute at request time
 *   (never baked into unauthenticated static HTML), then serve in <1ms from RAM.
 * - Server Actions call `invalidateQueryCache(...)` immediately after mutations so
 *   read-your-own-writes are always 100% fresh.
 */

export type CacheTag =
  | "academics"
  | "students"
  | "admissions"
  | "finance"
  | "examinations"
  | "users"
  | "messages";

interface CacheEntry {
  value: unknown;
  expiresAt: number;
  tags: readonly CacheTag[];
}

const DEFAULT_TTL_MS = 60_000; // 60 seconds

const globalForCache = globalThis as unknown as {
  __smQueryCache?: Map<string, CacheEntry>;
  __smInFlight?: Map<string, Promise<unknown>>;
};

function getStore(): Map<string, CacheEntry> {
  if (!globalForCache.__smQueryCache) {
    globalForCache.__smQueryCache = new Map<string, CacheEntry>();
  }
  return globalForCache.__smQueryCache;
}

function getInFlight(): Map<string, Promise<unknown>> {
  if (!globalForCache.__smInFlight) {
    globalForCache.__smInFlight = new Map<string, Promise<unknown>>();
  }
  return globalForCache.__smInFlight;
}

export async function cachedQuery<T>(
  key: string,
  tags: readonly CacheTag[],
  fetcher: () => Promise<T>,
  ttlMs = DEFAULT_TTL_MS,
): Promise<T> {
  await connection();

  const store = getStore();
  const now = performance.now();
  const hit = store.get(key);

  if (hit && hit.expiresAt > now) {
    return hit.value as T;
  }

  // Deduplicate concurrent identical requests (e.g. parallel prefetch + navigation)
  const inFlight = getInFlight();
  const pending = inFlight.get(key);
  if (pending) {
    return pending as Promise<T>;
  }

  const promise = fetcher()
    .then((result) => {
      store.set(key, {
        value: result,
        expiresAt: performance.now() + ttlMs,
        tags,
      });
      return result;
    })
    .finally(() => {
      inFlight.delete(key);
    });

  inFlight.set(key, promise);
  return promise;
}

export function invalidateQueryCache(...tags: CacheTag[]): void {
  const store = getStore();
  if (tags.length === 0) {
    store.clear();
    return;
  }

  const tagSet = new Set<CacheTag>(tags);
  for (const [key, entry] of store.entries()) {
    if (entry.tags.some((t) => tagSet.has(t))) {
      store.delete(key);
    }
  }
}
