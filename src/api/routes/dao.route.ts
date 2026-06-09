import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { getAdapter } from '../../adapters/chains';
import { env } from '../../config/env';
import { ok } from '../../lib/response';
import { requireApiKey } from '../../middleware/security';

const router = Router();

// GET /dao/state
router.get('/dao/state', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await getAdapter('midnight').execute('dao.state');
    ok(res, result, env.SIMULATION_MODE);
  } catch (err) {
    next(err);
  }
});

// POST /dao/open-election
const OpenElectionSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().min(1).max(2000),
  amount: z.number().optional(),
  type: z.string().optional(),
});

router.post('/dao/open-election', requireApiKey, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = OpenElectionSchema.parse(req.body);
    const result = await getAdapter('midnight').execute('dao.open-election', body);
    ok(res, result, env.SIMULATION_MODE, req.headers['x-request-id'] as string);
  } catch (err) {
    next(err);
  }
});

// POST /dao/cast-vote
const CastVoteSchema = z.object({
  proposalId: z.union([z.string(), z.number()]),
  vote: z.enum(['yes', 'no']),
  idempotencyKey: z.string().optional(),
});

router.post('/dao/cast-vote', requireApiKey, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = CastVoteSchema.parse(req.body);
    const result = await getAdapter('midnight').execute('dao.cast-vote', {
      proposalId: String(body.proposalId),
      vote: body.vote,
    });
    ok(res, result, env.SIMULATION_MODE, req.headers['x-request-id'] as string);
  } catch (err) {
    next(err);
  }
});

// POST /dao/fund-treasury
const FundTreasurySchema = z.object({
  amount: z.number().positive(),
  category: z.enum(['emergency', 'development', 'marketing', 'community']).optional(),
  idempotencyKey: z.string().optional(),
});

router.post('/dao/fund-treasury', requireApiKey, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = FundTreasurySchema.parse(req.body);
    const result = await getAdapter('midnight').execute('dao.fund-treasury', body);
    ok(res, result, env.SIMULATION_MODE, req.headers['x-request-id'] as string);
  } catch (err) {
    next(err);
  }
});

export default router;
