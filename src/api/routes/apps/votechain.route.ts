import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { ok, fail } from '../../../lib/response';
import { requireApiKey, requireAdmin } from '../../../middleware/security';
import { appData } from '../../../db/appData.service';
import { proofAdapter } from '../../../proof/midnight-proof.adapter';
import { env } from '../../../config/env';

const router = Router();

// ══════════════════════════════════════════════════════════════════════════════
// FEED
// ══════════════════════════════════════════════════════════════════════════════

router.get('/feed', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const proposals = appData.listProposals();
    ok(res, proposals, env.SIMULATION_MODE);
  } catch (err) { next(err); }
});

router.get('/feed/explore', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const proposals = appData.listProposals();
    ok(res, proposals, env.SIMULATION_MODE);
  } catch (err) { next(err); }
});

router.get('/feed/trending', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const proposals = appData.listProposalsTrending();
    ok(res, proposals, env.SIMULATION_MODE);
  } catch (err) { next(err); }
});

router.get('/feed/following', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const walletAddress = req.query.walletAddress as string;
    if (!walletAddress) {
      fail(res, 400, 'VALIDATION_ERROR', 'walletAddress query parameter required');
      return;
    }
    const followedIds = appData.getFollowedDaoIds(walletAddress);
    if (followedIds.length === 0) {
      ok(res, [], env.SIMULATION_MODE);
      return;
    }
    const proposals = appData.listProposals({ daoIds: followedIds });
    ok(res, proposals, env.SIMULATION_MODE);
  } catch (err) { next(err); }
});

// ══════════════════════════════════════════════════════════════════════════════
// DAO DISCOVERY
// ══════════════════════════════════════════════════════════════════════════════

router.get('/daos', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const daos = appData.listDaos();
    ok(res, daos, env.SIMULATION_MODE);
  } catch (err) { next(err); }
});

router.get('/daos/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const dao = appData.getDao(req.params.id);
    if (!dao) {
      fail(res, 404, 'NOT_FOUND', 'DAO not found');
      return;
    }
    ok(res, dao, env.SIMULATION_MODE);
  } catch (err) { next(err); }
});

// Admin: create a DAO
const CreateDaoSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(2000).default(''),
  chain: z.string().default('xrpl'),
});

router.post('/daos', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = CreateDaoSchema.parse(req.body);
    const dao = appData.createDao(body);
    ok(res, dao, env.SIMULATION_MODE);
  } catch (err) { next(err); }
});

const FollowSchema = z.object({
  daoId: z.string().min(1),
  walletAddress: z.string().min(1),
});

router.post('/daos/follow', requireApiKey, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = FollowSchema.parse(req.body);
    const dao = appData.getDao(body.daoId);
    if (!dao) {
      fail(res, 404, 'NOT_FOUND', 'DAO not found');
      return;
    }
    const created = appData.follow(body.daoId, body.walletAddress);
    ok(res, { followed: true, alreadyFollowing: !created }, env.SIMULATION_MODE);
  } catch (err) { next(err); }
});

router.post('/daos/unfollow', requireApiKey, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = FollowSchema.parse(req.body);
    const removed = appData.unfollow(body.daoId, body.walletAddress);
    ok(res, { unfollowed: removed }, env.SIMULATION_MODE);
  } catch (err) { next(err); }
});

// ══════════════════════════════════════════════════════════════════════════════
// PROPOSALS
// ══════════════════════════════════════════════════════════════════════════════

// Admin: create a proposal
const CreateProposalSchema = z.object({
  daoId: z.string().min(1),
  title: z.string().min(1).max(500),
  summary: z.string().max(1000).default(''),
  description: z.string().max(10000).default(''),
  chain: z.string().default('xrpl'),
  status: z.string().default('active'),
});

router.post('/proposals', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = CreateProposalSchema.parse(req.body);
    const dao = appData.getDao(body.daoId);
    if (!dao) {
      fail(res, 404, 'NOT_FOUND', 'DAO not found');
      return;
    }
    const proposal = appData.createProposal(body);
    ok(res, proposal, env.SIMULATION_MODE);
  } catch (err) { next(err); }
});

router.get('/proposals/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const proposal = appData.getProposal(req.params.id);
    if (!proposal) {
      fail(res, 404, 'NOT_FOUND', 'Proposal not found');
      return;
    }
    ok(res, proposal, env.SIMULATION_MODE);
  } catch (err) { next(err); }
});

const CommentSchema = z.object({
  proposalId: z.string().min(1),
  walletAddress: z.string().min(1),
  comment: z.string().min(1).max(5000),
});

router.post('/proposals/comment', requireApiKey, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = CommentSchema.parse(req.body);
    const proposal = appData.getProposal(body.proposalId);
    if (!proposal) {
      fail(res, 404, 'NOT_FOUND', 'Proposal not found');
      return;
    }
    const comment = appData.addComment(body);
    ok(res, comment, env.SIMULATION_MODE);
  } catch (err) { next(err); }
});

// ══════════════════════════════════════════════════════════════════════════════
// VOTING
// ══════════════════════════════════════════════════════════════════════════════

const VoteSchema = z.object({
  proposalId: z.string().min(1),
  walletAddress: z.string().min(1),
});

async function handleVote(choice: 'yes' | 'no' | 'abstain', req: Request, res: Response, next: NextFunction) {
  try {
    const body = VoteSchema.parse(req.body);
    const proposal = appData.getProposal(body.proposalId);
    if (!proposal) {
      fail(res, 404, 'NOT_FOUND', 'Proposal not found');
      return;
    }
    const txHash = `sim_tx_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const vote = appData.recordVote({
      proposalId: body.proposalId,
      walletAddress: body.walletAddress,
      choice,
      txHash,
    });
    if (!vote) {
      fail(res, 409, 'ALREADY_VOTED', 'This wallet has already voted on this proposal');
      return;
    }
    ok(res, { success: true, txHash: vote.txHash, chain: proposal.chain }, env.SIMULATION_MODE);
  } catch (err) { next(err); }
}

router.post('/vote/yes', requireApiKey, (req, res, next) => handleVote('yes', req, res, next));
router.post('/vote/no', requireApiKey, (req, res, next) => handleVote('no', req, res, next));
router.post('/vote/abstain', requireApiKey, (req, res, next) => handleVote('abstain', req, res, next));

// Private vote via Midnight proof server
const PrivateVoteSchema = z.object({
  proposalId: z.string().min(1),
  walletAddress: z.string().min(1),
  midnightWallet: z.string().min(1),
});

router.post('/vote/private', requireApiKey, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = PrivateVoteSchema.parse(req.body);
    const proposal = appData.getProposal(body.proposalId);
    if (!proposal) {
      fail(res, 404, 'NOT_FOUND', 'Proposal not found');
      return;
    }

    const status = await proofAdapter.status();
    let proofResult;
    let simulation = true;

    if (status.connected) {
      proofResult = await proofAdapter.generate({
        type: 'governance',
        inputs: { proposalId: body.proposalId, wallet: body.midnightWallet },
      });
      simulation = proofResult.simulation || false;
    } else {
      proofResult = {
        valid: true,
        proofHash: `sim_proof_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
        nullifier: `sim_nullifier_${Date.now()}`,
        simulation: true,
      };
    }

    const txHash = proofResult.proofHash || `sim_private_${Date.now()}`;
    const vote = appData.recordVote({
      proposalId: body.proposalId,
      walletAddress: body.walletAddress,
      choice: 'yes', // private votes don't reveal choice publicly
      txHash,
      isPrivate: true,
    });

    if (!vote) {
      fail(res, 409, 'ALREADY_VOTED', 'This wallet has already voted on this proposal');
      return;
    }

    ok(res, {
      success: true,
      txHash,
      chain: 'midnight',
      proof: proofResult,
    }, simulation);
  } catch (err) { next(err); }
});

export default router;

