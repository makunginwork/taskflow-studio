interface SlidingWindowEntry {
  timestamps: number[];
  windowMs: number;
}

const stores = new Map<string, Map<string, SlidingWindowEntry>>();

function getStore(namespace: string): Map<string, SlidingWindowEntry> {
  let store = stores.get(namespace);
  if (!store) {
    store = new Map<string, SlidingWindowEntry>();
    stores.set(namespace, store);
  }
  return store;
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return req.headers.get("x-real-ip") || "unknown-ip";
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

/**
 * Per-IP sliding-window log rate limiter (in-memory per runtime instance).
 */
export function consumeRateLimit(
  namespace: string,
  key: string,
  maxRequests: number,
  windowMs: number
): RateLimitResult {
  const store = getStore(namespace);
  const now = Date.now();
  const cutoff = now - windowMs;

  if (store.size > 2000) {
    for (const [k, entry] of store.entries()) {
      const active = entry.timestamps.filter((ts) => ts > now - entry.windowMs);
      if (active.length === 0) {
        store.delete(k);
      } else {
        entry.timestamps = active;
      }
    }
  }

  const existing = store.get(key);
  const hits = (existing?.timestamps ?? []).filter((ts) => ts > cutoff);

  if (hits.length >= maxRequests) {
    store.set(key, { timestamps: hits, windowMs });
    const oldest = hits[0] ?? now;
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((oldest + windowMs - now) / 1000)),
    };
  }

  hits.push(now);
  store.set(key, { timestamps: hits, windowMs });

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - hits.length),
    retryAfterSec: Math.max(1, Math.ceil(windowMs / 1000)),
  };
}

/**
 * Passive sliding-window check without incrementing the hit log.
 */
export function isRateLimited(
  namespace: string,
  key: string,
  maxRequests: number
): boolean {
  const store = getStore(namespace);
  const entry = store.get(key);
  if (!entry) return false;

  const now = Date.now();
  const active = entry.timestamps.filter((ts) => ts > now - entry.windowMs);
  if (active.length === 0) {
    store.delete(key);
    return false;
  }
  entry.timestamps = active;
  return active.length >= maxRequests;
}

export function resetRateLimit(namespace: string, key: string): void {
  getStore(namespace).delete(key);
}
