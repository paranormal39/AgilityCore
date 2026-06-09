import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../app';
import { registry } from '../registry/registry.service';

beforeAll(() => {
  process.env.ADMIN_API_KEY = 'test_admin_key_12345678';
  process.env.SIMULATION_MODE = 'true';
  process.env.DATABASE_URL = ':memory:';
  registry.init();
});

describe('GET /health', () => {
  it('returns 200 with status ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
  });
});

describe('GET /wallet/balance', () => {
  it('returns 200 in simulation mode', async () => {
    const res = await request(app).get('/wallet/balance');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.balance).toBeDefined();
  });
});

describe('GET /dao/state', () => {
  it('returns 200 in simulation mode', async () => {
    const res = await request(app).get('/dao/state');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

describe('POST /dao/cast-vote', () => {
  it('rejects without API key', async () => {
    const res = await request(app)
      .post('/dao/cast-vote')
      .send({ proposalId: '1', vote: 'yes' });
    expect(res.status).toBe(401);
  });

  it('accepts with admin key in simulation mode', async () => {
    const res = await request(app)
      .post('/dao/cast-vote')
      .set('Authorization', 'Bearer test_admin_key_12345678')
      .send({ proposalId: '1', vote: 'yes' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

describe('POST /agents/register', () => {
  it('rejects without admin key', async () => {
    const res = await request(app)
      .post('/agents/register')
      .set('Authorization', 'Bearer not_admin')
      .send({ agentName: 'test-agent', description: 'test', capabilities: ['test'] });
    expect(res.status).toBe(403);
  });

  it('registers agent with admin key', async () => {
    const res = await request(app)
      .post('/agents/register')
      .set('Authorization', 'Bearer test_admin_key_12345678')
      .send({ agentName: 'test-bot', description: 'Test agent', capabilities: ['dao', 'voting'] });
    expect(res.status).toBe(200);
    expect(res.body.data.agentName).toBe('test-bot');
    expect(res.body.data.apiKey).toBeDefined();
  });
});

describe('GET /agents', () => {
  it('returns agent list', async () => {
    const res = await request(app).get('/agents');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data.agents)).toBe(true);
  });
});

describe('GET /openapi.json', () => {
  it('returns valid OpenAPI spec', async () => {
    const res = await request(app).get('/openapi.json');
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe('3.0.3');
    expect(res.body.paths).toBeDefined();
  });
});
