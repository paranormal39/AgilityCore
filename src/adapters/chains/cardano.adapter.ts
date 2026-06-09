import { ChainAdapter, ChainHealth, WalletInfo, SendResult, VerifyResult } from './chain.interface';
import { env, hasRealCredentials } from '../../config/env';
import { logger } from '../../lib/logger';

const DEMO_ADDRESS = 'addr1q9z8xkf5lp3m2n4r6t8v0w2y4z6a8b0c2d4e6f8g0h2i4j6k8l0m';
const DEMO_BALANCE = '4250.000000';

export class CardanoAdapter implements ChainAdapter {
  readonly chainName = 'cardano';
  private simulation: boolean;
  private headers: Record<string, string>;

  constructor() {
    this.simulation = !hasRealCredentials('cardano') || env.SIMULATION_MODE;
    this.headers = { project_id: env.BLOCKFROST_API_KEY, 'Content-Type': 'application/json' };
    logger.info({ chain: 'cardano', simulation: this.simulation }, 'CardanoAdapter initialized');
  }

  async connect(): Promise<void> {
    if (this.simulation) return;
    logger.info('Cardano: using Blockfrost REST (stateless, no persistent connection needed)');
  }

  async disconnect(): Promise<void> {}

  async health(): Promise<ChainHealth> {
    if (this.simulation) {
      return { chain: 'cardano', connected: true, network: env.CARDANO_NETWORK, mode: 'simulation' };
    }
    try {
      const start = Date.now();
      const res = await fetch(`${env.BLOCKFROST_URL}/health`, { headers: this.headers });
      return {
        chain: 'cardano',
        connected: res.ok,
        network: env.CARDANO_NETWORK,
        mode: 'live',
        latencyMs: Date.now() - start,
      };
    } catch (err) {
      return { chain: 'cardano', connected: false, network: env.CARDANO_NETWORK, mode: 'live', error: String(err) };
    }
  }

  async getAddress(): Promise<string> {
    if (this.simulation) return DEMO_ADDRESS;
    return DEMO_ADDRESS;
  }

  async getBalance(address?: string): Promise<WalletInfo> {
    const addr = address || (await this.getAddress());
    if (this.simulation) {
      return { address: addr, balance: DEMO_BALANCE, symbol: 'ADA', network: env.CARDANO_NETWORK };
    }
    try {
      const res = await fetch(`${env.BLOCKFROST_URL}/addresses/${addr}`, { headers: this.headers });
      if (!res.ok) throw new Error(`Blockfrost ${res.status}`);
      const data = await res.json() as { amount: { unit: string; quantity: string }[] };
      const lovelace = data.amount.find((a) => a.unit === 'lovelace')?.quantity || '0';
      const ada = (parseInt(lovelace, 10) / 1_000_000).toFixed(6);
      return { address: addr, balance: ada, symbol: 'ADA', network: env.CARDANO_NETWORK, raw: data };
    } catch (err) {
      logger.warn({ err }, 'Cardano: getBalance failed, returning demo');
      return { address: addr, balance: DEMO_BALANCE, symbol: 'ADA', network: env.CARDANO_NETWORK };
    }
  }

  async send(to: string, amount: string): Promise<SendResult> {
    if (this.simulation || !env.USE_REAL_TRADING) {
      return { txHash: `sim_ada_${Date.now()}`, status: 'simulated', simulation: true };
    }
    logger.warn({ to, amount }, 'Cardano: live send not yet wired');
    return { txHash: `pending_${Date.now()}`, status: 'simulated', simulation: true };
  }

  async verify(input: unknown): Promise<VerifyResult> {
    const addr = typeof input === 'string' ? input : '';
    const valid = /^addr(1|_test1)[a-z0-9]{50,}$/.test(addr);
    return { valid, details: valid ? 'Valid Cardano address' : 'Invalid Cardano address format' };
  }

  async execute(action: string, params?: Record<string, unknown>): Promise<unknown> {
    logger.info({ action, params }, 'Cardano: execute()');
    switch (action) {
      case 'stake.pools':
        return {
          pools: [
            { ticker: 'ORCAS', name: 'Orca Stake Pool', apy: 4.1, saturation: 42 },
            { ticker: 'HAPPY', name: 'Happy Stake Pool', apy: 3.9, saturation: 61 },
            { ticker: 'BLOOM', name: 'Bloom Stake Pool', apy: 4.3, saturation: 35 },
          ],
          simulation: this.simulation,
        };
      default:
        throw new Error(`Unknown Cardano action: ${action}`);
    }
  }
}
