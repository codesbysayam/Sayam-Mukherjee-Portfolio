import type { Request, Response, NextFunction } from "express";

interface RateLimitOptions {
  windowMs: number;
  max: number;
  message: string;
}

const MAX_TRACKED_KEYS = 10000;

export function createRateLimiter({ windowMs, max, message }: RateLimitOptions) {
  const hits = new Map<string, number[]>();

  return function rateLimitMiddleware(
    req: Request,
    res: Response,
    next: NextFunction
  ): void {
    const key =
      (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ||
      req.ip ||
      req.socket?.remoteAddress ||
      "anonymous";

    const now = Date.now();
    const recent = (hits.get(key) || []).filter((ts) => now - ts < windowMs);

    if (recent.length >= max) {
      hits.set(key, recent);
      res.status(429).json({ error: message });
      return;
    }

    if (!hits.has(key) && hits.size >= MAX_TRACKED_KEYS) {
      const oldestKey = hits.keys().next().value;
      if (oldestKey !== undefined) {
        hits.delete(oldestKey);
      }
    }

    recent.push(now);
    hits.set(key, recent);
    next();
  };
}
