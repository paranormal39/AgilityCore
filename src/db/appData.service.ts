import Database from 'better-sqlite3';
import { v4 as uuidv4 } from 'uuid';
import { env } from '../config/env';
import { logger } from '../lib/logger';
import * as fs from 'fs';
import * as path from 'path';

// ── Types ────────────────────────────────────────────────────────────────────

export interface DaoRecord {
  id: string;
  name: string;
  description: string;
  chain: string;
  createdAt: string;
}

export interface ProposalRecord {
  id: string;
  daoId: string;
  title: string;
  summary: string;
  description: string;
  chain: string;
  status: string;
  yesVotes: number;
  noVotes: number;
  abstainVotes: number;
  createdAt: string;
}

export interface CommentRecord {
  id: string;
  proposalId: string;
  walletAddress: string;
  comment: string;
  createdAt: string;
}

export interface FollowRecord {
  daoId: string;
  walletAddress: string;
  createdAt: string;
}

export interface VoteRecord {
  id: string;
  proposalId: string;
  walletAddress: string;
  choice: 'yes' | 'no' | 'abstain';
  txHash: string;
  private: boolean;
  createdAt: string;
}

export interface NftListingRecord {
  id: string;
  collectionId: string;
  tokenId: string;
  price: number;
  currency: string;
  seller: string;
  buyer: string | null;
  status: 'active' | 'sold' | 'cancelled';
  chain: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface NftOfferRecord {
  id: string;
  nftId: string;
  buyer: string;
  seller: string;
  offer: number;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: string;
}

// ── Service ──────────────────────────────────────────────────────────────────

class AppDataService {
  private db: Database.Database | null = null;

  init(): void {
    const dbPath = env.DATABASE_URL;
    if (dbPath !== ':memory:') {
      const dir = path.dirname(dbPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    }
    this.db = new Database(dbPath);
    this.db.pragma('journal_mode = WAL');
    this.createTables();
    logger.info('AppDataService: tables initialized');
  }

  initWithDb(db: Database.Database): void {
    this.db = db;
    this.createTables();
  }

  private createTables(): void {
    if (!this.db) throw new Error('AppData not initialized');
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS daos (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        chain TEXT NOT NULL DEFAULT 'xrpl',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS proposals (
        id TEXT PRIMARY KEY,
        dao_id TEXT NOT NULL,
        title TEXT NOT NULL,
        summary TEXT NOT NULL DEFAULT '',
        description TEXT NOT NULL DEFAULT '',
        chain TEXT NOT NULL DEFAULT 'xrpl',
        status TEXT NOT NULL DEFAULT 'active',
        yes_votes INTEGER NOT NULL DEFAULT 0,
        no_votes INTEGER NOT NULL DEFAULT 0,
        abstain_votes INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        FOREIGN KEY (dao_id) REFERENCES daos(id)
      );

      CREATE TABLE IF NOT EXISTS comments (
        id TEXT PRIMARY KEY,
        proposal_id TEXT NOT NULL,
        wallet_address TEXT NOT NULL,
        comment TEXT NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY (proposal_id) REFERENCES proposals(id)
      );

      CREATE TABLE IF NOT EXISTS follows (
        dao_id TEXT NOT NULL,
        wallet_address TEXT NOT NULL,
        created_at TEXT NOT NULL,
        PRIMARY KEY (dao_id, wallet_address),
        FOREIGN KEY (dao_id) REFERENCES daos(id)
      );

      CREATE TABLE IF NOT EXISTS votes (
        id TEXT PRIMARY KEY,
        proposal_id TEXT NOT NULL,
        wallet_address TEXT NOT NULL,
        choice TEXT NOT NULL,
        tx_hash TEXT NOT NULL,
        private INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        FOREIGN KEY (proposal_id) REFERENCES proposals(id)
      );

      CREATE UNIQUE INDEX IF NOT EXISTS idx_votes_unique ON votes(proposal_id, wallet_address);

      CREATE TABLE IF NOT EXISTS nft_listings (
        id TEXT PRIMARY KEY,
        collection_id TEXT NOT NULL DEFAULT '',
        token_id TEXT NOT NULL,
        price REAL NOT NULL,
        currency TEXT NOT NULL DEFAULT 'XRP',
        seller TEXT NOT NULL,
        buyer TEXT,
        status TEXT NOT NULL DEFAULT 'active',
        chain TEXT NOT NULL DEFAULT 'xrpl',
        metadata TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS nft_offers (
        id TEXT PRIMARY KEY,
        nft_id TEXT NOT NULL,
        buyer TEXT NOT NULL,
        seller TEXT NOT NULL,
        offer REAL NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        created_at TEXT NOT NULL
      );
    `);
  }

  private getDb(): Database.Database {
    if (!this.db) throw new Error('AppData not initialized');
    return this.db;
  }

  // ── DAOs ─────────────────────────────────────────────────────────────────

  createDao(input: { name: string; description: string; chain: string }): DaoRecord {
    const record: DaoRecord = {
      id: `dao-${uuidv4().slice(0, 8)}`,
      name: input.name,
      description: input.description,
      chain: input.chain,
      createdAt: new Date().toISOString(),
    };
    this.getDb().prepare(
      'INSERT INTO daos (id, name, description, chain, created_at) VALUES (?, ?, ?, ?, ?)'
    ).run(record.id, record.name, record.description, record.chain, record.createdAt);
    return record;
  }

  listDaos(): (DaoRecord & { followers: number })[] {
    const rows = this.getDb().prepare(`
      SELECT d.*, COALESCE(f.cnt, 0) as followers
      FROM daos d
      LEFT JOIN (SELECT dao_id, COUNT(*) as cnt FROM follows GROUP BY dao_id) f ON f.dao_id = d.id
      ORDER BY d.created_at DESC
    `).all() as any[];
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      description: r.description,
      chain: r.chain,
      createdAt: r.created_at,
      followers: r.followers,
    }));
  }

  getDao(id: string): (DaoRecord & { followers: number; proposalCount: number }) | null {
    const row = this.getDb().prepare(`
      SELECT d.*,
        COALESCE((SELECT COUNT(*) FROM follows WHERE dao_id = d.id), 0) as followers,
        COALESCE((SELECT COUNT(*) FROM proposals WHERE dao_id = d.id), 0) as proposal_count
      FROM daos d WHERE d.id = ?
    `).get(id) as any;
    if (!row) return null;
    return {
      id: row.id,
      name: row.name,
      description: row.description,
      chain: row.chain,
      createdAt: row.created_at,
      followers: row.followers,
      proposalCount: row.proposal_count,
    };
  }

  // ── Follows ──────────────────────────────────────────────────────────────

  follow(daoId: string, walletAddress: string): boolean {
    try {
      this.getDb().prepare(
        'INSERT INTO follows (dao_id, wallet_address, created_at) VALUES (?, ?, ?)'
      ).run(daoId, walletAddress, new Date().toISOString());
      return true;
    } catch (err: any) {
      if (err.message?.includes('UNIQUE constraint')) return false;
      throw err;
    }
  }

  unfollow(daoId: string, walletAddress: string): boolean {
    const result = this.getDb().prepare(
      'DELETE FROM follows WHERE dao_id = ? AND wallet_address = ?'
    ).run(daoId, walletAddress);
    return result.changes > 0;
  }

  getFollowedDaoIds(walletAddress: string): string[] {
    const rows = this.getDb().prepare(
      'SELECT dao_id FROM follows WHERE wallet_address = ?'
    ).all(walletAddress) as any[];
    return rows.map((r) => r.dao_id);
  }

  // ── Proposals ────────────────────────────────────────────────────────────

  createProposal(input: {
    daoId: string;
    title: string;
    summary: string;
    description: string;
    chain: string;
    status?: string;
  }): ProposalRecord {
    const record: ProposalRecord = {
      id: `proposal-${uuidv4().slice(0, 8)}`,
      daoId: input.daoId,
      title: input.title,
      summary: input.summary,
      description: input.description,
      chain: input.chain,
      status: input.status || 'active',
      yesVotes: 0,
      noVotes: 0,
      abstainVotes: 0,
      createdAt: new Date().toISOString(),
    };
    this.getDb().prepare(`
      INSERT INTO proposals (id, dao_id, title, summary, description, chain, status, yes_votes, no_votes, abstain_votes, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      record.id, record.daoId, record.title, record.summary, record.description,
      record.chain, record.status, record.yesVotes, record.noVotes, record.abstainVotes, record.createdAt,
    );
    return record;
  }

  listProposals(filters?: { daoIds?: string[]; status?: string }): (ProposalRecord & { daoName: string; commentCount: number })[] {
    let sql = `
      SELECT p.*, d.name as dao_name,
        COALESCE((SELECT COUNT(*) FROM comments WHERE proposal_id = p.id), 0) as comment_count
      FROM proposals p
      JOIN daos d ON d.id = p.dao_id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (filters?.daoIds && filters.daoIds.length > 0) {
      sql += ` AND p.dao_id IN (${filters.daoIds.map(() => '?').join(',')})`;
      params.push(...filters.daoIds);
    }
    if (filters?.status) {
      sql += ' AND p.status = ?';
      params.push(filters.status);
    }
    sql += ' ORDER BY p.created_at DESC';

    const rows = this.getDb().prepare(sql).all(...params) as any[];
    return rows.map((r) => ({
      id: r.id,
      daoId: r.dao_id,
      daoName: r.dao_name,
      title: r.title,
      summary: r.summary,
      description: r.description,
      chain: r.chain,
      status: r.status,
      yesVotes: r.yes_votes,
      noVotes: r.no_votes,
      abstainVotes: r.abstain_votes,
      createdAt: r.created_at,
      commentCount: r.comment_count,
    }));
  }

  listProposalsTrending(): (ProposalRecord & { daoName: string; commentCount: number; engagement: number })[] {
    const rows = this.getDb().prepare(`
      SELECT p.*, d.name as dao_name,
        COALESCE((SELECT COUNT(*) FROM comments WHERE proposal_id = p.id), 0) as comment_count,
        (p.yes_votes + p.no_votes + p.abstain_votes + COALESCE((SELECT COUNT(*) FROM comments WHERE proposal_id = p.id), 0)) as engagement
      FROM proposals p
      JOIN daos d ON d.id = p.dao_id
      ORDER BY engagement DESC, p.created_at DESC
    `).all() as any[];
    return rows.map((r) => ({
      id: r.id,
      daoId: r.dao_id,
      daoName: r.dao_name,
      title: r.title,
      summary: r.summary,
      description: r.description,
      chain: r.chain,
      status: r.status,
      yesVotes: r.yes_votes,
      noVotes: r.no_votes,
      abstainVotes: r.abstain_votes,
      createdAt: r.created_at,
      commentCount: r.comment_count,
      engagement: r.engagement,
    }));
  }

  getProposal(id: string): (ProposalRecord & { daoName: string; comments: CommentRecord[] }) | null {
    const row = this.getDb().prepare(`
      SELECT p.*, d.name as dao_name FROM proposals p
      JOIN daos d ON d.id = p.dao_id
      WHERE p.id = ?
    `).get(id) as any;
    if (!row) return null;

    const comments = this.getDb().prepare(
      'SELECT * FROM comments WHERE proposal_id = ? ORDER BY created_at ASC'
    ).all(id) as any[];

    return {
      id: row.id,
      daoId: row.dao_id,
      daoName: row.dao_name,
      title: row.title,
      summary: row.summary,
      description: row.description,
      chain: row.chain,
      status: row.status,
      yesVotes: row.yes_votes,
      noVotes: row.no_votes,
      abstainVotes: row.abstain_votes,
      createdAt: row.created_at,
      comments: comments.map((c: any) => ({
        id: c.id,
        proposalId: c.proposal_id,
        walletAddress: c.wallet_address,
        comment: c.comment,
        createdAt: c.created_at,
      })),
    };
  }

  // ── Comments ─────────────────────────────────────────────────────────────

  addComment(input: { proposalId: string; walletAddress: string; comment: string }): CommentRecord {
    const record: CommentRecord = {
      id: `comment-${uuidv4().slice(0, 8)}`,
      proposalId: input.proposalId,
      walletAddress: input.walletAddress,
      comment: input.comment,
      createdAt: new Date().toISOString(),
    };
    this.getDb().prepare(
      'INSERT INTO comments (id, proposal_id, wallet_address, comment, created_at) VALUES (?, ?, ?, ?, ?)'
    ).run(record.id, record.proposalId, record.walletAddress, record.comment, record.createdAt);
    return record;
  }

  // ── Votes ────────────────────────────────────────────────────────────────

  recordVote(input: {
    proposalId: string;
    walletAddress: string;
    choice: 'yes' | 'no' | 'abstain';
    txHash: string;
    isPrivate?: boolean;
  }): VoteRecord | null {
    const record: VoteRecord = {
      id: `vote-${uuidv4().slice(0, 8)}`,
      proposalId: input.proposalId,
      walletAddress: input.walletAddress,
      choice: input.choice,
      txHash: input.txHash,
      private: input.isPrivate || false,
      createdAt: new Date().toISOString(),
    };
    try {
      this.getDb().prepare(
        'INSERT INTO votes (id, proposal_id, wallet_address, choice, tx_hash, private, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).run(record.id, record.proposalId, record.walletAddress, record.choice, record.txHash, record.private ? 1 : 0, record.createdAt);
    } catch (err: any) {
      if (err.message?.includes('UNIQUE constraint')) return null; // double vote
      throw err;
    }
    // Update vote tallies
    const col = input.choice === 'yes' ? 'yes_votes' : input.choice === 'no' ? 'no_votes' : 'abstain_votes';
    this.getDb().prepare(`UPDATE proposals SET ${col} = ${col} + 1 WHERE id = ?`).run(input.proposalId);
    return record;
  }

  // ── NFT Listings ─────────────────────────────────────────────────────────

  createListing(input: {
    collectionId: string;
    tokenId: string;
    price: number;
    currency: string;
    seller: string;
    chain?: string;
    metadata?: Record<string, unknown>;
  }): NftListingRecord {
    const record: NftListingRecord = {
      id: `listing-${uuidv4().slice(0, 8)}`,
      collectionId: input.collectionId,
      tokenId: input.tokenId,
      price: input.price,
      currency: input.currency,
      seller: input.seller,
      buyer: null,
      status: 'active',
      chain: input.chain || 'xrpl',
      metadata: input.metadata || null,
      createdAt: new Date().toISOString(),
    };
    this.getDb().prepare(`
      INSERT INTO nft_listings (id, collection_id, token_id, price, currency, seller, buyer, status, chain, metadata, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      record.id, record.collectionId, record.tokenId, record.price, record.currency,
      record.seller, record.buyer, record.status, record.chain,
      record.metadata ? JSON.stringify(record.metadata) : null, record.createdAt,
    );
    return record;
  }

  getListing(id: string): NftListingRecord | null {
    const row = this.getDb().prepare('SELECT * FROM nft_listings WHERE id = ?').get(id) as any;
    if (!row) return null;
    return {
      id: row.id,
      collectionId: row.collection_id,
      tokenId: row.token_id,
      price: row.price,
      currency: row.currency,
      seller: row.seller,
      buyer: row.buyer,
      status: row.status,
      chain: row.chain,
      metadata: row.metadata ? JSON.parse(row.metadata) : null,
      createdAt: row.created_at,
    };
  }

  buyListing(listingId: string, buyer: string): NftListingRecord | null {
    const listing = this.getListing(listingId);
    if (!listing || listing.status !== 'active') return null;
    this.getDb().prepare(
      'UPDATE nft_listings SET status = ?, buyer = ? WHERE id = ?'
    ).run('sold', buyer, listingId);
    return { ...listing, status: 'sold', buyer };
  }

  // ── NFT Offers ───────────────────────────────────────────────────────────

  createOffer(input: { nftId: string; buyer: string; seller: string; offer: number }): NftOfferRecord {
    const record: NftOfferRecord = {
      id: `offer-${uuidv4().slice(0, 8)}`,
      nftId: input.nftId,
      buyer: input.buyer,
      seller: input.seller,
      offer: input.offer,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    this.getDb().prepare(
      'INSERT INTO nft_offers (id, nft_id, buyer, seller, offer, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(record.id, record.nftId, record.buyer, record.seller, record.offer, record.status, record.createdAt);
    return record;
  }

  getOffersBySeller(seller: string): NftOfferRecord[] {
    const rows = this.getDb().prepare(
      'SELECT * FROM nft_offers WHERE seller = ? ORDER BY created_at DESC'
    ).all(seller) as any[];
    return rows.map((r) => ({
      id: r.id,
      nftId: r.nft_id,
      buyer: r.buyer,
      seller: r.seller,
      offer: r.offer,
      status: r.status,
      createdAt: r.created_at,
    }));
  }

  getOffer(id: string): NftOfferRecord | null {
    const row = this.getDb().prepare('SELECT * FROM nft_offers WHERE id = ?').get(id) as any;
    if (!row) return null;
    return {
      id: row.id,
      nftId: row.nft_id,
      buyer: row.buyer,
      seller: row.seller,
      offer: row.offer,
      status: row.status,
      createdAt: row.created_at,
    };
  }

  acceptOffer(offerId: string, seller: string): NftOfferRecord | null {
    const offer = this.getOffer(offerId);
    if (!offer || offer.seller !== seller || offer.status !== 'pending') return null;
    this.getDb().prepare('UPDATE nft_offers SET status = ? WHERE id = ?').run('accepted', offerId);
    return { ...offer, status: 'accepted' };
  }
}

export const appData = new AppDataService();
