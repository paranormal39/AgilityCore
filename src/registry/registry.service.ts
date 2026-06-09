import Database from 'better-sqlite3';
import { v4 as uuidv4 } from 'uuid';
import { env } from '../config/env';
import { logger } from '../lib/logger';
import * as fs from 'fs';
import * as path from 'path';

export interface AgentRecord {
  id: string;
  agentName: string;
  description: string;
  capabilities: string[];
  apiKey: string;
  createdAt: string;
  updatedAt: string;
  active: boolean;
  metadata?: Record<string, unknown>;
}

export interface RegisterAgentInput {
  agentName: string;
  description: string;
  capabilities: string[];
  metadata?: Record<string, unknown>;
}

class RegistryService {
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
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS agents (
        id TEXT PRIMARY KEY,
        agent_name TEXT UNIQUE NOT NULL,
        description TEXT NOT NULL,
        capabilities TEXT NOT NULL,
        api_key TEXT UNIQUE NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        active INTEGER NOT NULL DEFAULT 1,
        metadata TEXT
      )
    `);
    logger.info({ dbPath }, 'Registry: SQLite database initialized');

    // Seed Mothra if not exists
    const existing = this.db.prepare('SELECT id FROM agents WHERE agent_name = ?').get('mothra');
    if (!existing) {
      this.register({
        agentName: 'mothra',
        description: 'Governance agent — DAO proposal analysis and voting coordination',
        capabilities: ['dao', 'voting', 'analysis', 'governance'],
      });
      logger.info('Registry: seeded Mothra agent');
    }
  }

  register(input: RegisterAgentInput): AgentRecord {
    if (!this.db) throw new Error('Registry not initialized');
    const record: AgentRecord = {
      id: uuidv4(),
      agentName: input.agentName,
      description: input.description,
      capabilities: input.capabilities,
      apiKey: `vc_agent_${uuidv4().replace(/-/g, '')}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      active: true,
      metadata: input.metadata,
    };
    this.db.prepare(`
      INSERT INTO agents (id, agent_name, description, capabilities, api_key, created_at, updated_at, active, metadata)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      record.id,
      record.agentName,
      record.description,
      JSON.stringify(record.capabilities),
      record.apiKey,
      record.createdAt,
      record.updatedAt,
      1,
      record.metadata ? JSON.stringify(record.metadata) : null,
    );
    logger.info({ agentName: record.agentName }, 'Registry: agent registered');
    return record;
  }

  findByName(agentName: string): AgentRecord | null {
    if (!this.db) throw new Error('Registry not initialized');
    const row = this.db.prepare('SELECT * FROM agents WHERE agent_name = ? AND active = 1').get(agentName) as Record<string, unknown> | undefined;
    return row ? this.rowToRecord(row) : null;
  }

  findByApiKey(apiKey: string): AgentRecord | null {
    if (!this.db) throw new Error('Registry not initialized');
    const row = this.db.prepare('SELECT * FROM agents WHERE api_key = ? AND active = 1').get(apiKey) as Record<string, unknown> | undefined;
    return row ? this.rowToRecord(row) : null;
  }

  listAll(): AgentRecord[] {
    if (!this.db) throw new Error('Registry not initialized');
    const rows = this.db.prepare('SELECT * FROM agents WHERE active = 1 ORDER BY created_at DESC').all() as Record<string, unknown>[];
    return rows.map((r) => this.rowToRecord(r));
  }

  private rowToRecord(row: Record<string, unknown>): AgentRecord {
    return {
      id: row.id as string,
      agentName: row.agent_name as string,
      description: row.description as string,
      capabilities: JSON.parse(row.capabilities as string) as string[],
      apiKey: row.api_key as string,
      createdAt: row.created_at as string,
      updatedAt: row.updated_at as string,
      active: (row.active as number) === 1,
      metadata: row.metadata ? JSON.parse(row.metadata as string) as Record<string, unknown> : undefined,
    };
  }
}

export const registry = new RegistryService();
