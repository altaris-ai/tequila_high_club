import { z } from "zod";

// Input sanitization helper
export function sanitizeInput(input: string): string {
  return input
    .trim()
    .replace(/[<>]/g, '') // Remove potential HTML tags
    .slice(0, 1000); // Limit length to prevent overflow
}

// Username validation
export const usernameSchema = z.string()
  .min(2, "Username must be at least 2 characters")
  .max(30, "Username must be less than 30 characters")
  .regex(/^@?[a-zA-Z0-9_]+$/, "Username can only contain letters, numbers, and underscores");

// Message validation
export const messageSchema = z.string()
  .max(500, "Message must be less than 500 characters")
  .optional()
  .transform(val => val ? sanitizeInput(val) : val);

// Venue ID validation
export const venueIdSchema = z.number()
  .int("Venue ID must be an integer")
  .positive("Venue ID must be positive");

// Shot type validation
export const shotTypeSchema = z.enum(['house', 'premium', 'top-shelf']);

// Redemption code validation
export const redemptionCodeSchema = z.string()
  .length(6, "Redemption code must be 6 characters")
  .regex(/^[A-Z0-9]+$/, "Invalid redemption code format");

// Pagination validation
export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

// Search query validation
export const searchQuerySchema = z.string()
  .min(1, "Search query is required")
  .max(100, "Search query too long")
  .transform(sanitizeInput);

// Community post validation
export const communityPostSchema = z.object({
  content: z.string()
    .min(1, "Post content is required")
    .max(500, "Post content too long")
    .transform(sanitizeInput),
  imageUrl: z.string().url().optional().nullable(),
  rating: z.number().min(0).max(5).optional().nullable(),
});

// Review validation
export const reviewSchema = z.object({
  rating: z.number().min(0).max(5),
  aroma: z.number().min(0).max(5).optional(),
  flavor: z.number().min(0).max(5).optional(),
  finish: z.number().min(0).max(5).optional(),
  balance: z.number().min(0).max(5).optional(),
  value: z.number().min(0).max(5).optional(),
  notes: z.string().max(1000).optional().transform(val => val ? sanitizeInput(val) : val),
});

// API error response
export class ValidationError extends Error {
  constructor(
    public message: string,
    public statusCode: number = 400,
    public errors?: any
  ) {
    super(message);
    this.name = 'ValidationError';
  }
}

// Request validation middleware wrapper
export function validateRequest<T>(schema: z.ZodSchema<T>) {
  return (req: any, res: any, next: any) => {
    try {
      const validated = schema.parse(req.body);
      req.validatedBody = validated;
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          error: 'Validation failed',
          details: error.errors
        });
      }
      next(error);
    }
  };
}

// Rate limiting helper
const requestCounts = new Map<string, { count: number; resetTime: number }>();

export function checkRateLimit(
  identifier: string,
  maxRequests: number = 100,
  windowMs: number = 60000 // 1 minute
): boolean {
  const now = Date.now();
  const userRequests = requestCounts.get(identifier);

  if (!userRequests || now > userRequests.resetTime) {
    requestCounts.set(identifier, {
      count: 1,
      resetTime: now + windowMs
    });
    return true;
  }

  if (userRequests.count >= maxRequests) {
    return false;
  }

  userRequests.count++;
  return true;
}

// Clean up old rate limit entries periodically
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of requestCounts.entries()) {
    if (now > value.resetTime) {
      requestCounts.delete(key);
    }
  }
}, 60000); // Clean up every minute