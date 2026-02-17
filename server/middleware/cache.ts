import type { Request, Response, NextFunction } from "express";

interface CacheEntry {
  data: any;
  expiry: number;
}

const cache = new Map<string, CacheEntry>();

export function responseCache(ttlSeconds: number = 60) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (req.method !== 'GET') return next();
    
    const key = req.originalUrl;
    const cached = cache.get(key);
    
    if (cached && cached.expiry > Date.now()) {
      res.json(cached.data);
      return;
    }
    
    const originalJson = res.json.bind(res);
    res.json = function (body: any) {
      if (res.statusCode === 200) {
        cache.set(key, { data: body, expiry: Date.now() + ttlSeconds * 1000 });
      }
      return originalJson(body);
    };
    
    next();
  };
}

export function clearCache(pattern?: string) {
  if (!pattern) {
    cache.clear();
    return;
  }
  for (const key of cache.keys()) {
    if (key.includes(pattern)) cache.delete(key);
  }
}

setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of cache.entries()) {
    if (entry.expiry < now) cache.delete(key);
  }
}, 60000);
