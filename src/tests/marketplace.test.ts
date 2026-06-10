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

describe('Marketplace NFT Listing', () => {
  let listingId: string;

  it('POST /api/v1/marketplace/nft/list requires auth', async () => {
    const res = await request(app)
      .post('/api/v1/marketplace/nft/list')
      .send({ collectionId: 'col-1', tokenId: 'tok-1', price: 100 });
    expect(res.status).toBe(401);
  });

  it('POST /api/v1/marketplace/nft/list creates listing', async () => {
    const res = await request(app)
      .post('/api/v1/marketplace/nft/list')
      .set('Authorization', `Bearer ${USER_KEY}`)
      .send({ collectionId: 'col-1', tokenId: 'tok-1', price: 100, currency: 'XRP' });
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBeDefined();
    expect(res.body.data.price).toBe(100);
    expect(res.body.data.status).toBe('active');
    listingId = res.body.data.id;
  });

  it('GET /api/v1/marketplace/nft/:id returns listing', async () => {
    const res = await request(app).get(`/api/v1/marketplace/nft/${listingId}`);
    expect(res.status).toBe(200);
    expect(res.body.data.tokenId).toBe('tok-1');
    expect(res.body.data.status).toBe('active');
  });

  it('GET /api/v1/marketplace/nft/:id returns 404 for unknown', async () => {
    const res = await request(app).get('/api/v1/marketplace/nft/nonexistent');
    expect(res.status).toBe(404);
  });
});

describe('Marketplace NFT Purchase', () => {
  let listingId: string;

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/v1/marketplace/nft/list')
      .set('Authorization', `Bearer ${USER_KEY}`)
      .send({ collectionId: 'col-2', tokenId: 'tok-2', price: 50, currency: 'XRP' });
    listingId = res.body.data.id;
  });

  it('POST /api/v1/marketplace/nft/buy purchases listing', async () => {
    const res = await request(app)
      .post('/api/v1/marketplace/nft/buy')
      .set('Authorization', `Bearer ${USER_KEY}`)
      .send({ listingId, buyer: 'rBuyer1' });
    expect(res.status).toBe(200);
    expect(res.body.data.success).toBe(true);
    expect(res.body.data.txHash).toBeDefined();
    expect(res.body.data.listing.status).toBe('sold');
  });

  it('POST /api/v1/marketplace/nft/buy fails on sold listing', async () => {
    const res = await request(app)
      .post('/api/v1/marketplace/nft/buy')
      .set('Authorization', `Bearer ${USER_KEY}`)
      .send({ listingId, buyer: 'rBuyer2' });
    expect(res.status).toBe(404);
  });
});

describe('Marketplace Private Offers', () => {
  let offerId: string;

  it('POST /api/v1/marketplace/nft/private-offer creates offer', async () => {
    const res = await request(app)
      .post('/api/v1/marketplace/nft/private-offer')
      .set('Authorization', `Bearer ${USER_KEY}`)
      .send({ nftId: 'nft-abc', buyer: 'rBuyer1', seller: 'rSeller1', offer: 500 });
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBeDefined();
    expect(res.body.data.status).toBe('pending');
    offerId = res.body.data.id;
  });

  it('GET /api/v1/marketplace/nft/offers requires seller param', async () => {
    const res = await request(app)
      .get('/api/v1/marketplace/nft/offers')
      .set('Authorization', `Bearer ${USER_KEY}`);
    expect(res.status).toBe(400);
  });

  it('GET /api/v1/marketplace/nft/offers returns offers for seller', async () => {
    const res = await request(app)
      .get('/api/v1/marketplace/nft/offers?seller=rSeller1')
      .set('Authorization', `Bearer ${USER_KEY}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
    expect(res.body.data[0].seller).toBe('rSeller1');
  });

  it('GET /api/v1/marketplace/nft/offers returns empty for other seller', async () => {
    const res = await request(app)
      .get('/api/v1/marketplace/nft/offers?seller=rOtherSeller')
      .set('Authorization', `Bearer ${USER_KEY}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(0);
  });

  it('POST /api/v1/marketplace/nft/offer/accept rejects wrong seller', async () => {
    const res = await request(app)
      .post('/api/v1/marketplace/nft/offer/accept')
      .set('Authorization', `Bearer ${USER_KEY}`)
      .send({ offerId, seller: 'rWrongSeller' });
    expect(res.status).toBe(404);
  });

  it('POST /api/v1/marketplace/nft/offer/accept works for correct seller', async () => {
    const res = await request(app)
      .post('/api/v1/marketplace/nft/offer/accept')
      .set('Authorization', `Bearer ${USER_KEY}`)
      .send({ offerId, seller: 'rSeller1' });
    expect(res.status).toBe(200);
    expect(res.body.data.success).toBe(true);
    expect(res.body.data.offer.status).toBe('accepted');
  });

  it('POST /api/v1/marketplace/nft/offer/accept rejects already-accepted offer', async () => {
    const res = await request(app)
      .post('/api/v1/marketplace/nft/offer/accept')
      .set('Authorization', `Bearer ${USER_KEY}`)
      .send({ offerId, seller: 'rSeller1' });
    expect(res.status).toBe(404);
  });
});
