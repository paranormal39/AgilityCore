import { Router, Request, Response } from 'express';
import { getAllAdapters } from '../../adapters/chains';
import { proofAdapter } from '../../proof/midnight-proof.adapter';
import { env } from '../../config/env';
import { ok } from '../../lib/response';

const router = Router();

router.get('/health', async (_req: Request, res: Response) => {
  const chains: Record<string, unknown> = {};
  for (const [name, adapter] of getAllAdapters()) {
    chains[name] = await adapter.health();
  }
  const proof = await proofAdapter.status();

  ok(res, {
    status: 'ok',
    version: '1.0.0',
    environment: env.NODE_ENV,
    simulation: env.SIMULATION_MODE,
    uptime: process.uptime(),
    chains,
    proofServer: proof,
  });
});

export default router;
