import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { getAdapter } from '../../adapters/chains';
import { env } from '../../config/env';
import { ok, fail } from '../../lib/response';
import { requireApiKey, strictRateLimit } from '../../middleware/security';

const router = Router();

// GET /wallet/address
router.get('/wallet/address', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const midnight = getAdapter('midnight');
    const address = await midnight.getAddress();
    ok(res, { address, chain: 'midnight', network: env.MIDNIGHT_NETWORK }, env.SIMULATION_MODE);
  } catch (err) {
    next(err);
  }
});

// GET /wallet/balance
router.get('/wallet/balance', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const midnight = getAdapter('midnight');
    const info = await midnight.getBalance();
    ok(res, { ...info, simulation: env.SIMULATION_MODE }, env.SIMULATION_MODE);
  } catch (err) {
    next(err);
  }
});

// GET /user/balance
router.get('/user/balance', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const midnight = getAdapter('midnight');
    const address = (req.query.address as string) || undefined;
    const info = await midnight.getBalance(address);
    ok(res, { ...info, simulation: env.SIMULATION_MODE }, env.SIMULATION_MODE);
  } catch (err) {
    next(err);
  }
});

// GET /treasury/balance
router.get('/treasury/balance', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await getAdapter('midnight').execute('dao.state');
    const state = result as Record<string, unknown>;
    ok(res, {
      total: 1100,
      emergency: 500,
      development: 400,
      marketing: 100,
      community: 100,
      simulation: env.SIMULATION_MODE,
      contractAddress: state.contract,
    }, env.SIMULATION_MODE);
  } catch (err) {
    next(err);
  }
});

// POST /wallet/send
const SendSchema = z.object({
  to: z.string().min(10, 'Recipient address required'),
  amount: z.string().regex(/^\d+(\.\d+)?$/, 'Amount must be a positive number'),
  idempotencyKey: z.string().optional(),
});

router.post(
  '/wallet/send',
  requireApiKey,
  strictRateLimit,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = SendSchema.parse(req.body);
      if (!env.USE_REAL_TRADING && !env.SIMULATION_MODE) {
        fail(res, 403, 'TRADING_DISABLED', 'Set USE_REAL_TRADING=true to enable live sends');
        return;
      }
      const result = await getAdapter('midnight').send(body.to, body.amount);
      ok(res, { ...result, to: body.to, amount: body.amount }, env.SIMULATION_MODE, req.headers['x-request-id'] as string);
    } catch (err) {
      next(err);
    }
  }
);

// POST /wallet/tokens/register
const RegisterTokenSchema = z.object({
  tokenName: z.string().min(1),
  contractAddress: z.string().optional(),
});

router.post(
  '/wallet/tokens/register',
  requireApiKey,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = RegisterTokenSchema.parse(req.body);
      const result = await getAdapter('midnight').execute('tokens.register', body);
      ok(res, result, env.SIMULATION_MODE);
    } catch (err) {
      next(err);
    }
  }
);

// GET /wallet/tokens/stats
router.get('/wallet/tokens/stats', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await getAdapter('midnight').execute('tokens.stats');
    ok(res, result, env.SIMULATION_MODE);
  } catch (err) {
    next(err);
  }
});

export default router;
