import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { ok } from '../../../lib/response';
import { requireApiKey } from '../../../middleware/security';

const router = Router();

const PLACEHOLDER = (endpoint: string) => ({
  status: 'not_implemented',
  message: `${endpoint} — integration contract defined, implementation pending`,
  docs: '/docs#VoteChain',
});

router.post('/proposal/create', requireApiKey, async (req: Request, res: Response, next: NextFunction) => {
  try {
    z.object({ title: z.string(), description: z.string(), options: z.array(z.string()).optional() }).parse(req.body);
    ok(res, PLACEHOLDER('POST /api/v1/votechain/proposal/create'), true);
  } catch (err) { next(err); }
});

router.post('/proposal/vote', requireApiKey, async (req: Request, res: Response, next: NextFunction) => {
  try {
    z.object({ proposalId: z.string(), vote: z.string() }).parse(req.body);
    ok(res, PLACEHOLDER('POST /api/v1/votechain/proposal/vote'), true);
  } catch (err) { next(err); }
});

router.post('/proposal/delegate', requireApiKey, async (req: Request, res: Response, next: NextFunction) => {
  try {
    z.object({ proposalId: z.string(), delegateTo: z.string() }).parse(req.body);
    ok(res, PLACEHOLDER('POST /api/v1/votechain/proposal/delegate'), true);
  } catch (err) { next(err); }
});

router.get('/proposal/results', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    ok(res, PLACEHOLDER('GET /api/v1/votechain/proposal/results'), true);
  } catch (err) { next(err); }
});

export default router;
