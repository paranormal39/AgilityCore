import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { ok } from '../../../lib/response';
import { requireApiKey } from '../../../middleware/security';

const router = Router();

const PLACEHOLDER = (endpoint: string) => ({
  status: 'not_implemented',
  message: `${endpoint} — integration contract defined, implementation pending`,
  docs: '/docs#KingdomOfGold',
});

router.post('/asset/mint', requireApiKey, async (req: Request, res: Response, next: NextFunction) => {
  try {
    z.object({ assetType: z.string(), metadata: z.record(z.unknown()).optional() }).parse(req.body);
    ok(res, PLACEHOLDER('POST /api/v1/kog/asset/mint'), true);
  } catch (err) { next(err); }
});

router.post('/asset/upgrade', requireApiKey, async (req: Request, res: Response, next: NextFunction) => {
  try {
    z.object({ assetId: z.string(), upgradeType: z.string() }).parse(req.body);
    ok(res, PLACEHOLDER('POST /api/v1/kog/asset/upgrade'), true);
  } catch (err) { next(err); }
});

router.post('/quest/reward', requireApiKey, async (req: Request, res: Response, next: NextFunction) => {
  try {
    z.object({ questId: z.string(), playerId: z.string() }).parse(req.body);
    ok(res, PLACEHOLDER('POST /api/v1/kog/quest/reward'), true);
  } catch (err) { next(err); }
});

export default router;
