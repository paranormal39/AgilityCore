import { describe, it, expect, beforeAll } from 'vitest';
import Database from 'better-sqlite3';
import request from 'supertest';
import app from '../app';
import { registry } from '../registry/registry.service';
import { appData } from '../db/appData.service';
import { env } from '../config/env';

const ADMIN_KEY = env.ADMIN_API_KEY;
const USER_KEY = 'user_api_key_abcdefgh';

beforeAll(() => {
  const db = new Database(':memory:');
  registry.init();
  appData.initWithDb(db);
});

describe('VoteChain Feed', () => {
  it('GET /api/v1/votechain/feed returns empty array initially', async () => {
    const res = await request(app).get('/api/v1/votechain/feed');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data).toHaveLength(0);
  });

  it('GET /api/v1/votechain/feed/explore returns 200', async () => {
    const res = await request(app).get('/api/v1/votechain/feed/explore');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('GET /api/v1/votechain/feed/trending returns 200', async () => {
    const res = await request(app).get('/api/v1/votechain/feed/trending');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('GET /api/v1/votechain/feed/following requires walletAddress', async () => {
    const res = await request(app).get('/api/v1/votechain/feed/following');
    expect(res.status).toBe(400);
  });

  it('GET /api/v1/votechain/feed/following returns empty for unknown wallet', async () => {
    const res = await request(app).get('/api/v1/votechain/feed/following?walletAddress=rUnknown');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(0);
  });
});

describe('VoteChain DAO Discovery', () => {
  let daoId: string;

  it('POST /api/v1/votechain/daos requires admin key', async () => {
    const res = await request(app)
      .post('/api/v1/votechain/daos')
      .set('Authorization', `Bearer ${USER_KEY}`)
      .send({ name: 'Test DAO' });
    expect(res.status).toBe(403);
  });

  it('POST /api/v1/votechain/daos creates DAO with admin key', async () => {
    const res = await request(app)
      .post('/api/v1/votechain/daos')
      .set('Authorization', `Bearer ${ADMIN_KEY}`)
      .send({ name: 'XAO DAO', description: 'Test DAO', chain: 'xrpl' });
    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe('XAO DAO');
    expect(res.body.data.id).toBeDefined();
    daoId = res.body.data.id;
  });

  it('GET /api/v1/votechain/daos lists DAOs', async () => {
    const res = await request(app).get('/api/v1/votechain/daos');
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
    expect(res.body.data[0].name).toBe('XAO DAO');
  });

  it('GET /api/v1/votechain/daos/:id returns DAO profile', async () => {
    const res = await request(app).get(`/api/v1/votechain/daos/${daoId}`);
    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe('XAO DAO');
    expect(res.body.data.followers).toBe(0);
    expect(res.body.data.proposalCount).toBe(0);
  });

  it('GET /api/v1/votechain/daos/:id returns 404 for unknown', async () => {
    const res = await request(app).get('/api/v1/votechain/daos/nonexistent');
    expect(res.status).toBe(404);
  });

  it('POST /api/v1/votechain/daos/follow requires auth', async () => {
    const res = await request(app)
      .post('/api/v1/votechain/daos/follow')
      .send({ daoId, walletAddress: 'rWallet1' });
    expect(res.status).toBe(401);
  });

  it('POST /api/v1/votechain/daos/follow works', async () => {
    const res = await request(app)
      .post('/api/v1/votechain/daos/follow')
      .set('Authorization', `Bearer ${USER_KEY}`)
      .send({ daoId, walletAddress: 'rWallet1' });
    expect(res.status).toBe(200);
    expect(res.body.data.followed).toBe(true);
  });

  it('POST /api/v1/votechain/daos/follow idempotent', async () => {
    const res = await request(app)
      .post('/api/v1/votechain/daos/follow')
      .set('Authorization', `Bearer ${USER_KEY}`)
      .send({ daoId, walletAddress: 'rWallet1' });
    expect(res.status).toBe(200);
    expect(res.body.data.alreadyFollowing).toBe(true);
  });

  it('POST /api/v1/votechain/daos/unfollow works', async () => {
    const res = await request(app)
      .post('/api/v1/votechain/daos/unfollow')
      .set('Authorization', `Bearer ${USER_KEY}`)
      .send({ daoId, walletAddress: 'rWallet1' });
    expect(res.status).toBe(200);
    expect(res.body.data.unfollowed).toBe(true);
  });
});

describe('VoteChain Proposals & Comments', () => {
  let daoId: string;
  let proposalId: string;

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/v1/votechain/daos')
      .set('Authorization', `Bearer ${ADMIN_KEY}`)
      .send({ name: 'Proposal DAO', chain: 'xrpl' });
    daoId = res.body.data.id;
  });

  it('POST /api/v1/votechain/proposals creates proposal', async () => {
    const res = await request(app)
      .post('/api/v1/votechain/proposals')
      .set('Authorization', `Bearer ${ADMIN_KEY}`)
      .send({ daoId, title: 'Grant Program', summary: 'Fund grants', description: 'Details here', chain: 'xrpl' });
    expect(res.status).toBe(200);
    expect(res.body.data.title).toBe('Grant Program');
    proposalId = res.body.data.id;
  });

  it('GET /api/v1/votechain/proposals/:id returns proposal', async () => {
    const res = await request(app).get(`/api/v1/votechain/proposals/${proposalId}`);
    expect(res.status).toBe(200);
    expect(res.body.data.title).toBe('Grant Program');
    expect(res.body.data.comments).toHaveLength(0);
  });

  it('POST /api/v1/votechain/proposals/comment adds comment', async () => {
    const res = await request(app)
      .post('/api/v1/votechain/proposals/comment')
      .set('Authorization', `Bearer ${USER_KEY}`)
      .send({ proposalId, walletAddress: 'rWallet1', comment: 'Great idea!' });
    expect(res.status).toBe(200);
    expect(res.body.data.comment).toBe('Great idea!');
  });

  it('Proposal now has 1 comment', async () => {
    const res = await request(app).get(`/api/v1/votechain/proposals/${proposalId}`);
    expect(res.body.data.comments).toHaveLength(1);
  });
});

describe('VoteChain Voting', () => {
  let proposalId: string;

  beforeAll(async () => {
    const daoRes = await request(app)
      .post('/api/v1/votechain/daos')
      .set('Authorization', `Bearer ${ADMIN_KEY}`)
      .send({ name: 'Vote DAO', chain: 'xrpl' });
    const propRes = await request(app)
      .post('/api/v1/votechain/proposals')
      .set('Authorization', `Bearer ${ADMIN_KEY}`)
      .send({ daoId: daoRes.body.data.id, title: 'Vote Test', chain: 'xrpl' });
    proposalId = propRes.body.data.id;
  });

  it('POST /api/v1/votechain/vote/yes records vote', async () => {
    const res = await request(app)
      .post('/api/v1/votechain/vote/yes')
      .set('Authorization', `Bearer ${USER_KEY}`)
      .send({ proposalId, walletAddress: 'rVoter1' });
    expect(res.status).toBe(200);
    expect(res.body.data.success).toBe(true);
    expect(res.body.data.txHash).toBeDefined();
    expect(res.body.data.chain).toBe('xrpl');
  });

  it('Double vote returns 409', async () => {
    const res = await request(app)
      .post('/api/v1/votechain/vote/yes')
      .set('Authorization', `Bearer ${USER_KEY}`)
      .send({ proposalId, walletAddress: 'rVoter1' });
    expect(res.status).toBe(409);
  });

  it('Different wallet can vote no', async () => {
    const res = await request(app)
      .post('/api/v1/votechain/vote/no')
      .set('Authorization', `Bearer ${USER_KEY}`)
      .send({ proposalId, walletAddress: 'rVoter2' });
    expect(res.status).toBe(200);
    expect(res.body.data.success).toBe(true);
  });

  it('Vote tallies update correctly', async () => {
    const res = await request(app).get(`/api/v1/votechain/proposals/${proposalId}`);
    expect(res.body.data.yesVotes).toBe(1);
    expect(res.body.data.noVotes).toBe(1);
    expect(res.body.data.abstainVotes).toBe(0);
  });

  it('POST /api/v1/votechain/vote/private returns simulation proof', async () => {
    const res = await request(app)
      .post('/api/v1/votechain/vote/private')
      .set('Authorization', `Bearer ${USER_KEY}`)
      .send({ proposalId, walletAddress: 'rVoter3', midnightWallet: 'mn_wallet_123' });
    expect(res.status).toBe(200);
    expect(res.body.data.success).toBe(true);
    expect(res.body.data.chain).toBe('midnight');
    expect(res.body.data.proof).toBeDefined();
    expect(res.body.meta.simulation).toBe(true);
  });
});
