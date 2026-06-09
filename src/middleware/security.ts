import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { Request, Response, NextFunction } from 'express';
import { env } from '../config/env';
import { fail } from '../lib/response';

export const helmetMiddleware = helmet();

export const corsMiddleware = cors({
  origin: env.CORS_ORIGINS.split(',').map((o) => o.trim()),
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID', 'X-Idempotency-Key'],
  credentials: true,
});

export const globalRateLimit = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many requests' } },
});

export const strictRateLimit = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many requests on this endpoint' } },
});

export function requestId(req: Request, _res: Response, next: NextFunction): void {
  req.headers['x-request-id'] = req.headers['x-request-id'] || `vc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  next();
}

export function requireApiKey(req: Request, res: Response, next: NextFunction): void {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) {
    fail(res, 401, 'UNAUTHORIZED', 'Bearer token required');
    return;
  }
  const token = auth.slice(7);
  // Admin key allows everything
  if (token === env.ADMIN_API_KEY) {
    (req as Request & { agentKey?: string; isAdmin?: boolean }).isAdmin = true;
    next();
    return;
  }
  // Check per-agent keys via registry (injected at route level when needed)
  // This base guard just ensures a token is present and non-empty
  if (token.length < 8) {
    fail(res, 401, 'UNAUTHORIZED', 'Invalid API key');
    return;
  }
  (req as Request & { apiKey?: string }).apiKey = token;
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) {
    fail(res, 401, 'UNAUTHORIZED', 'Bearer token required');
    return;
  }
  const token = auth.slice(7);
  if (token !== env.ADMIN_API_KEY) {
    fail(res, 403, 'FORBIDDEN', 'Admin API key required');
    return;
  }
  next();
}

export function sanitizeBody(req: Request, _res: Response, next: NextFunction): void {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeObject(req.body);
  }
  next();
}

function sanitizeObject(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === 'string') {
      out[k] = v.replace(/[<>"'`\\]/g, '').substring(0, 1000).trim();
    } else if (typeof v === 'object' && v !== null && !Array.isArray(v)) {
      out[k] = sanitizeObject(v as Record<string, unknown>);
    } else {
      out[k] = v;
    }
  }
  return out;
}
