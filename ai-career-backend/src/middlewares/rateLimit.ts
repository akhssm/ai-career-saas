import { NextFunction, Request, Response } from "express";

interface RateLimitOptions {
  windowMs: number;
  max: number;
  message: string;
}

interface Bucket {
  count: number;
  resetAt: number;
}

/**
 * Create a lightweight sliding-window in-memory rate limiter keyed by client IP.
 */
export function createRateLimiter({ windowMs, max, message }: RateLimitOptions) {
  const buckets = new Map<string, Bucket>();

  return (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    const key = req.ip || req.socket.remoteAddress || "unknown";

    // Prune expired buckets opportunistically when map grows.
    if (buckets.size > 1000) {
      for (const [entryKey, bucket] of buckets) {
        if (bucket.resetAt <= now) {
          buckets.delete(entryKey);
        }
      }
    }

    const existing = buckets.get(key);
    if (!existing || existing.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }

    if (existing.count >= max) {
      const retryAfterSec = Math.max(
        1,
        Math.ceil((existing.resetAt - now) / 1000)
      );
      res.setHeader("Retry-After", String(retryAfterSec));
      res.status(429).json({ message });
      return;
    }

    existing.count += 1;
    next();
  };
}
