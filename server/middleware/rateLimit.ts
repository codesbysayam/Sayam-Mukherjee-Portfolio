import type { Request, Response, NextFunction } from "express";

export interface RateLimitOptions {
  windowMs: number;
  max: number;
  message: string;
  maxKeys?: number;
  skip?: (req: Request) => boolean;
}

interface CounterEntry {
  count: number;
  resetAt: number;
}

const DEFAULT_MAX_KEYS = 10_000;
const CLEANUP_INTERVAL_MS = 60_000;

/**
 * Bounded fixed-window in-memory rate limiter.
 *
 * Security properties:
 * - Never parses `X-Forwarded-For` directly; relies exclusively on Express's
 *   `req.ip` (governed by `app.set("trust proxy", ...)`).
 * - Stores a fixed-size `{ count, resetAt }` counter per key (O(1) memory per key).
 * - Periodically sweeps expired keys and caps total tracked keys at `maxKeys`.
 *   If full even after sweeping expired entries, fails closed with 503 rather
 *   than evicting active entries or allowing unbounded memory growth.
 */
export function createRateLimiter({
  windowMs,
  max,
  message,
  maxKeys = DEFAULT_MAX_KEYS,
  skip,
}: RateLimitOptions) {
  const counters = new Map<string, CounterEntry>();

  const pruneExpired = (now: number): void => {
    for (const [key, entry] of counters) {
      if (entry.resetAt <= now) {
        counters.delete(key);
      }
    }
  };

  const cleanupTimer = setInterval(() => {
    pruneExpired(Date.now());
  }, Math.min(CLEANUP_INTERVAL_MS, Math.max(1000, windowMs)));

  // Ensure the background timer never prevents graceful shutdown or test exit.
  cleanupTimer.unref?.();

  return function rateLimitMiddleware(
    req: Request,
    res: Response,
    next: NextFunction
  ): void {
    if (skip?.(req)) {
      next();
      return;
    }

    const key = req.ip || req.socket?.remoteAddress || "unknown";
    const now = Date.now();

    let entry = counters.get(key);
    if (!entry || entry.resetAt <= now) {
      if (!entry && counters.size >= maxKeys) {
        pruneExpired(now);
      }
      if (!entry && counters.size >= maxKeys) {
        const retryAfterSec = Math.max(1, Math.ceil(windowMs / 1000));
        res.setHeader("Retry-After", String(retryAfterSec));
        res.status(503).json({
          error: "Service temporarily busy. Please retry shortly.",
        });
        return;
      }
      entry = { count: 0, resetAt: now + windowMs };
      counters.set(key, entry);
    }

    const resetSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    res.setHeader("RateLimit-Limit", String(max));
    res.setHeader("RateLimit-Reset", String(resetSec));

    if (entry.count >= max) {
      res.setHeader("RateLimit-Remaining", "0");
      res.setHeader("Retry-After", String(resetSec));
      res.status(429).json({ error: message });
      return;
    }

    entry.count += 1;
    res.setHeader("RateLimit-Remaining", String(Math.max(0, max - entry.count)));
    next();
  };
}
