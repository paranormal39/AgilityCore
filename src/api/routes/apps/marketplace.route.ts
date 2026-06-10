import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { ok, fail } from '../../../lib/response';
import { requireApiKey } from '../../../middleware/security';
import { appData } from '../../../db/appData.service';
import { env } from '../../../config/env';

const router = Router();

// ══════════════════════════════════════════════════════════════════════════════
// NFT LISTING
// ══════════════════════════════════════════════════════════════════════════════

const ListSchema = z.object({
  collectionId: z.string().min(1),
  tokenId: z.string().min(1),
  price: z.number().positive(),
  currency: z.string().default('XRP'),
});

router.post('/nft/list', requireApiKey, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = ListSchema.parse(req.body);
    const apiKey = (req as any).apiKey || 'admin';
    const listing = appData.createListing({
      collectionId: body.collectionId,
      tokenId: body.tokenId,
      price: body.price,
      currency: body.currency,
      seller: apiKey,
    });
    ok(res, listing, env.SIMULATION_MODE);
  } catch (err) { next(err); }
});

// ══════════════════════════════════════════════════════════════════════════════
// NFT PURCHASE
// ══════════════════════════════════════════════════════════════════════════════

const BuySchema = z.object({
  listingId: z.string().min(1),
  buyer: z.string().min(1),
});

router.post('/nft/buy', requireApiKey, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = BuySchema.parse(req.body);
    const listing = appData.buyListing(body.listingId, body.buyer);
    if (!listing) {
      fail(res, 404, 'NOT_FOUND', 'Listing not found or already sold');
      return;
    }
    const txHash = `sim_tx_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    ok(res, {
      success: true,
      txHash,
      chain: listing.chain,
      listing,
    }, env.SIMULATION_MODE);
  } catch (err) { next(err); }
});

// ══════════════════════════════════════════════════════════════════════════════
// PRIVATE OFFERS
// ══════════════════════════════════════════════════════════════════════════════

const PrivateOfferSchema = z.object({
  nftId: z.string().min(1),
  buyer: z.string().min(1),
  seller: z.string().min(1),
  offer: z.number().positive(),
});

router.post('/nft/private-offer', requireApiKey, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = PrivateOfferSchema.parse(req.body);
    const offer = appData.createOffer(body);
    ok(res, offer, env.SIMULATION_MODE);
  } catch (err) { next(err); }
});

// GET offers — only the seller can retrieve their offers (must be before /nft/:id)
router.get('/nft/offers', requireApiKey, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const seller = req.query.seller as string;
    if (!seller) {
      fail(res, 400, 'VALIDATION_ERROR', 'seller query parameter required');
      return;
    }
    const offers = appData.getOffersBySeller(seller);
    ok(res, offers, env.SIMULATION_MODE);
  } catch (err) { next(err); }
});

// ══════════════════════════════════════════════════════════════════════════════
// NFT DETAILS (must be after /nft/offers to avoid :id catching 'offers')
// ══════════════════════════════════════════════════════════════════════════════

router.get('/nft/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const listing = appData.getListing(req.params.id);
    if (!listing) {
      fail(res, 404, 'NOT_FOUND', 'NFT listing not found');
      return;
    }
    ok(res, listing, env.SIMULATION_MODE);
  } catch (err) { next(err); }
});

// ══════════════════════════════════════════════════════════════════════════════
// OFFER ACCEPTANCE
// ══════════════════════════════════════════════════════════════════════════════

const AcceptOfferSchema = z.object({
  offerId: z.string().min(1),
  seller: z.string().min(1),
});

router.post('/nft/offer/accept', requireApiKey, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = AcceptOfferSchema.parse(req.body);
    const offer = appData.acceptOffer(body.offerId, body.seller);
    if (!offer) {
      fail(res, 404, 'NOT_FOUND', 'Offer not found, not yours, or already processed');
      return;
    }
    ok(res, { success: true, offer }, env.SIMULATION_MODE);
  } catch (err) { next(err); }
});

export default router;

