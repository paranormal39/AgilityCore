import express, { Request, Response } from 'express';
import pinoHttp from 'pino-http';
import swaggerUi from 'swagger-ui-express';

import { helmetMiddleware, corsMiddleware, globalRateLimit, requestId, sanitizeBody } from './middleware/security';
import { errorHandler } from './middleware/errorHandler';
import { openApiSpec } from './api/swagger';
import { logger } from './lib/logger';

import healthRouter from './api/routes/health.route';
import walletRouter from './api/routes/wallet.route';
import daoRouter from './api/routes/dao.route';
import agentsRouter from './api/routes/agents.route';
import votechainRouter from './api/routes/apps/votechain.route';
import marketplaceRouter from './api/routes/apps/marketplace.route';
import agilityRouter from './api/routes/apps/agility.route';
import kogRouter from './api/routes/apps/kog.route';
import whaleWatcherRouter from './api/routes/apps/whalewatcher.route';

const app = express();

// ── Global middleware ─────────────────────────────────────────────────────────
app.use(helmetMiddleware);
app.use(corsMiddleware);
app.use(requestId);
app.use(express.json({ limit: '10kb' }));
app.use(sanitizeBody);
app.use(globalRateLimit);
app.use(pinoHttp({ logger }));

// ── Swagger / OpenAPI ────────────────────────────────────────────────────────
app.get('/openapi.json', (_req: Request, res: Response) => res.json(openApiSpec));
app.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec, {
  customSiteTitle: 'VaultChain Core API',
  swaggerOptions: { persistAuthorization: true },
}));

// ── Core routes ───────────────────────────────────────────────────────────────
app.use('/', healthRouter);
app.use('/', walletRouter);
app.use('/', daoRouter);
app.use('/', agentsRouter);

// ── Future application namespaces ─────────────────────────────────────────────
app.use('/api/v1/votechain',    votechainRouter);
app.use('/api/v1/marketplace',  marketplaceRouter);
app.use('/api/v1/agility',      agilityRouter);
app.use('/api/v1/kog',          kogRouter);
app.use('/api/v1/whalewatcher', whaleWatcherRouter);

// ── 404 ───────────────────────────────────────────────────────────────────────
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: { code: 'NOT_FOUND', message: 'Endpoint not found' },
    meta: { timestamp: new Date().toISOString() },
  });
});

// ── Error handler ─────────────────────────────────────────────────────────────
app.use(errorHandler);

export default app;
