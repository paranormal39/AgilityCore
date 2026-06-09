import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { registry } from '../../registry/registry.service';
import { getAdapter } from '../../adapters/chains';
import { env } from '../../config/env';
import { ok, fail } from '../../lib/response';
import { requireAdmin, requireApiKey } from '../../middleware/security';

const router = Router();

// POST /agents/register  (admin only)
const RegisterAgentSchema = z.object({
  agentName: z.string().min(1).max(100).regex(/^[a-z0-9-_]+$/, 'Lowercase alphanumeric, hyphens, underscores only'),
  description: z.string().min(1).max(500),
  capabilities: z.array(z.string()).min(1),
  metadata: z.record(z.unknown()).optional(),
});

router.post('/agents/register', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = RegisterAgentSchema.parse(req.body);
    const existing = registry.findByName(body.agentName);
    if (existing) {
      fail(res, 409, 'AGENT_EXISTS', `Agent "${body.agentName}" is already registered`);
      return;
    }
    const agent = registry.register(body);
    // Return full record (including apiKey) only on creation
    ok(res, agent, false);
  } catch (err) {
    next(err);
  }
});

// GET /agents
router.get('/agents', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const agents = registry.listAll().map((a) => ({
      id: a.id,
      agentName: a.agentName,
      description: a.description,
      capabilities: a.capabilities,
      createdAt: a.createdAt,
      active: a.active,
    }));
    ok(res, { agents, count: agents.length });
  } catch (err) {
    next(err);
  }
});

// GET /agents/:agentName
router.get('/agents/:agentName', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const agent = registry.findByName(req.params.agentName);
    if (!agent) {
      fail(res, 404, 'AGENT_NOT_FOUND', `Agent "${req.params.agentName}" not found`);
      return;
    }
    ok(res, {
      id: agent.id,
      agentName: agent.agentName,
      description: agent.description,
      capabilities: agent.capabilities,
      createdAt: agent.createdAt,
      active: agent.active,
      metadata: agent.metadata,
    });
  } catch (err) {
    next(err);
  }
});

// POST /agents/:agentName/execute  (requires agent API key or admin)
const ExecuteSchema = z.object({
  action: z.string().min(1),
  chain: z.enum(['midnight', 'xrpl', 'xahau', 'cardano']).optional().default('midnight'),
  params: z.record(z.unknown()).optional(),
});

router.post('/agents/:agentName/execute', requireApiKey, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const agent = registry.findByName(req.params.agentName);
    if (!agent) {
      fail(res, 404, 'AGENT_NOT_FOUND', `Agent "${req.params.agentName}" not found`);
      return;
    }
    const body = ExecuteSchema.parse(req.body);
    const adapter = getAdapter(body.chain);
    const result = await adapter.execute(body.action, body.params);
    ok(res, { agentName: agent.agentName, action: body.action, chain: body.chain, result }, env.SIMULATION_MODE);
  } catch (err) {
    next(err);
  }
});

// POST /agents/mothra/proposal
router.post('/agents/mothra/proposal', requireApiKey, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = z.object({
      title: z.string().min(1),
      description: z.string().min(1),
      amount: z.number().optional(),
    }).parse(req.body);
    const result = await getAdapter('midnight').execute('dao.open-election', body);
    ok(res, { agent: 'mothra', action: 'proposal', result }, env.SIMULATION_MODE);
  } catch (err) {
    next(err);
  }
});

// POST /agents/mothra/analyze
router.post('/agents/mothra/analyze', requireApiKey, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = z.object({ target: z.string().optional() }).parse(req.body);
    const daoState = await getAdapter('midnight').execute('dao.state');
    const xrplMarket = await getAdapter('xrpl').execute('market.data');
    ok(res, {
      agent: 'mothra',
      action: 'analyze',
      target: body.target || 'all',
      analysis: {
        dao: daoState,
        market: xrplMarket,
        recommendation: 'Simulation analysis — connect real adapters for live data',
        timestamp: new Date().toISOString(),
      },
    }, env.SIMULATION_MODE);
  } catch (err) {
    next(err);
  }
});

export default router;
