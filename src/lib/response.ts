import { Response } from 'express';

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
  meta?: {
    simulation?: boolean;
    timestamp: string;
    requestId?: string;
  };
}

export function ok<T>(res: Response, data: T, simulation = false, requestId?: string): void {
  const body: ApiResponse<T> = {
    success: true,
    data,
    meta: { simulation, timestamp: new Date().toISOString(), requestId },
  };
  res.json(body);
}

export function fail(
  res: Response,
  status: number,
  code: string,
  message: string,
  details?: unknown
): void {
  const body: ApiResponse = {
    success: false,
    error: { code, message, details },
    meta: { timestamp: new Date().toISOString() },
  };
  res.status(status).json(body);
}
