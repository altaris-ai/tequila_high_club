import { Request, Response, NextFunction } from 'express';

// Query performance monitoring
interface QueryMetrics {
  query: string;
  duration: number;
  timestamp: Date;
}

const queryMetrics: QueryMetrics[] = [];
const MAX_METRICS = 1000; // Keep last 1000 queries

export function trackQueryPerformance(query: string, duration: number) {
  queryMetrics.push({
    query,
    duration,
    timestamp: new Date()
  });
  
  // Keep only recent metrics
  if (queryMetrics.length > MAX_METRICS) {
    queryMetrics.shift();
  }
  
  // Log slow queries
  if (duration > 1000) {
    console.warn(`Slow query detected (${duration}ms):`, query);
  }
}

// Response caching
const cache = new Map<string, { data: any; expiry: number }>();

export function cacheResponse(key: string, data: any, ttl: number = 60000) {
  cache.set(key, {
    data,
    expiry: Date.now() + ttl
  });
}

export function getCachedResponse(key: string): any | null {
  const cached = cache.get(key);
  if (!cached) return null;
  
  if (Date.now() > cached.expiry) {
    cache.delete(key);
    return null;
  }
  
  return cached.data;
}

// Clean up expired cache entries
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of cache.entries()) {
    if (now > value.expiry) {
      cache.delete(key);
    }
  }
}, 60000); // Clean every minute

// Caching middleware
export function cacheMiddleware(ttl: number = 60000) {
  return (req: Request, res: Response, next: NextFunction) => {
    // Only cache GET requests
    if (req.method !== 'GET') {
      return next();
    }
    
    const key = `${req.originalUrl || req.url}`;
    const cached = getCachedResponse(key);
    
    if (cached) {
      return res.json(cached);
    }
    
    // Store original json method
    const originalJson = res.json.bind(res);
    
    // Override json method to cache response
    res.json = (body: any) => {
      // Only cache successful responses
      if (res.statusCode === 200) {
        cacheResponse(key, body, ttl);
      }
      return originalJson(body);
    };
    
    next();
  };
}

// Request timing middleware
export function timingMiddleware(req: Request, res: Response, next: NextFunction) {
  const start = Date.now();
  
  // Store original end method
  const originalEnd = res.end.bind(res);
  
  // Override end method to measure timing
  res.end = (...args: any[]) => {
    const duration = Date.now() - start;
    res.setHeader('X-Response-Time', `${duration}ms`);
    
    // Log slow requests
    if (duration > 2000) {
      console.warn(`Slow request: ${req.method} ${req.path} - ${duration}ms`);
    }
    
    return originalEnd(...args);
  };
  
  next();
}

// Batch query helper
export class QueryBatcher<T> {
  private batch: Array<{ key: string; resolve: (value: T) => void; reject: (error: any) => void }> = [];
  private timeout: NodeJS.Timeout | null = null;
  
  constructor(
    private batchProcessor: (keys: string[]) => Promise<Map<string, T>>,
    private batchDelay: number = 10,
    private maxBatchSize: number = 100
  ) {}
  
  async get(key: string): Promise<T> {
    return new Promise((resolve, reject) => {
      this.batch.push({ key, resolve, reject });
      
      if (this.batch.length >= this.maxBatchSize) {
        this.processBatch();
      } else if (!this.timeout) {
        this.timeout = setTimeout(() => this.processBatch(), this.batchDelay);
      }
    });
  }
  
  private async processBatch() {
    if (this.timeout) {
      clearTimeout(this.timeout);
      this.timeout = null;
    }
    
    const currentBatch = this.batch;
    this.batch = [];
    
    if (currentBatch.length === 0) return;
    
    try {
      const keys = currentBatch.map(item => item.key);
      const results = await this.batchProcessor(keys);
      
      currentBatch.forEach(({ key, resolve, reject }) => {
        const result = results.get(key);
        if (result !== undefined) {
          resolve(result);
        } else {
          reject(new Error(`No result for key: ${key}`));
        }
      });
    } catch (error) {
      currentBatch.forEach(({ reject }) => reject(error));
    }
  }
}

// Database connection pooling configuration
export const dbPoolConfig = {
  max: 20, // Maximum number of connections
  idleTimeoutMillis: 30000, // How long a client is allowed to remain idle
  connectionTimeoutMillis: 2000, // How long to wait for a connection
};

// Optimize pagination
export function getPaginationParams(page: string | number = 1, limit: string | number = 20) {
  const pageNum = Math.max(1, typeof page === 'string' ? parseInt(page) : page);
  const limitNum = Math.min(100, Math.max(1, typeof limit === 'string' ? parseInt(limit) : limit));
  const offset = (pageNum - 1) * limitNum;
  
  return {
    limit: limitNum,
    offset,
    page: pageNum
  };
}

// Performance metrics endpoint data
export function getPerformanceMetrics() {
  const recentQueries = queryMetrics.slice(-100);
  const avgDuration = recentQueries.reduce((sum, m) => sum + m.duration, 0) / recentQueries.length || 0;
  const slowQueries = recentQueries.filter(m => m.duration > 1000);
  
  return {
    totalQueries: queryMetrics.length,
    averageQueryTime: Math.round(avgDuration),
    slowQueriesCount: slowQueries.length,
    cacheSize: cache.size,
    cacheHitRate: 0, // Would need to track hits/misses for accurate rate
    recentSlowQueries: slowQueries.slice(-10).map(q => ({
      query: q.query.substring(0, 100),
      duration: q.duration,
      timestamp: q.timestamp
    }))
  };
}