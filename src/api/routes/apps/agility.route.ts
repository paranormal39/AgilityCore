import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { ok } from '../../../lib/response';
import { requireApiKey } from '../../../middleware/security';

const router = Router();

const PLACEHOLDER = (endpoint: string) => ({
  status: 'not_implemented',
  message: `${endpoint} — integration contract defined, implementation pending`,
  docs: '/docs#Agility',
});

router.post('/proof/create', requireApiKey, async (req: Request, res: Response, next: NextFunction) => {
  try {
    z.object({ type: z.string(), inputs: z.record(z.unknown()) }).parse(req.body);
    ok(res, PLACEHOLDER('POST /api/v1/agility/proof/create'), true);
  } catch (err) { next(err); }
});

router.post('/proof/verify', requireApiKey, async (req: Request, res: Response, next: NextFunction) => {
  try {
    z.object({ proofHash: z.string() }).parse(req.body);
    ok(res, PLACEHOLDER('POST /api/v1/agility/proof/verify'), true);
  } catch (err) { next(err); }
});

router.get('/credential/status', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    ok(res, PLACEHOLDER('GET /api/v1/agility/credential/status'), true);
  } catch (err) { next(err); }
});

export default router;
