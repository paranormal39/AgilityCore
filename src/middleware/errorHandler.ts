import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { logger } from '../lib/logger';
import { env } from '../config/env';

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const requestId = req.headers['x-request-id'] as string | undefined;

  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed',
        details: err.flatten().fieldErrors,
      },
      meta: { timestamp: new Date().toISOString(), requestId },
    });
    return;
  }

  if (err instanceof Error) {
    logger.error({ err, requestId, path: req.path }, 'Unhandled error');
    const status = (err as Error & { status?: number }).status ?? 500;
    res.status(status).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: env.NODE_ENV === 'production' ? 'Internal server error' : (err as Error).message,
      },
      meta: { timestamp: new Date().toISOString(), requestId },
    });
    return;
  }

  logger.error({ err, requestId }, 'Unknown error');
  res.status(500).json({
    success: false,
    error: { code: 'INTERNAL_ERROR', message: 'Internal server error' },
    meta: { timestamp: new Date().toISOString(), requestId },
  });
}
