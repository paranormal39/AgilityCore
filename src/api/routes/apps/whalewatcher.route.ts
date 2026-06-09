import { Router, Request, Response, NextFunction } from 'express';
import { getAdapter } from '../../../adapters/chains';
import { ok } from '../../../lib/response';
import { env } from '../../../config/env';

const router = Router();

router.get('/wallet/analyze', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const address = req.query.address as string | undefined;
    const chain = (req.query.chain as string) || 'xrpl';

    if (chain === 'xrpl' || chain === 'xahau') {
      const info = await getAdapter(chain as 'xrpl' | 'xahau').getBalance(address);
      ok(res, {
        address: info.address,
        balance: info.balance,
        symbol: info.symbol,
        riskScore: 'low',
        signals: [],
        simulation: env.SIMULATION_MODE,
      }, env.SIMULATION_MODE);
    } else {
      ok(res, {
        status: 'not_implemented',
        message: `Whale analysis for chain "${chain}" — pending`,
        docs: '/docs#WhaleWatcher',
      }, true);
    }
  } catch (err) { next(err); }
});

router.get('/market/signals', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const market = await getAdapter('xrpl').execute('market.data');
    ok(res, {
      signals: [],
      marketSnapshot: market,
      simulation: env.SIMULATION_MODE,
      generatedAt: new Date().toISOString(),
    }, env.SIMULATION_MODE);
  } catch (err) { next(err); }
});

export default router;
