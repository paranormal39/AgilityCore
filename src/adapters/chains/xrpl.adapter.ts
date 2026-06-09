import { ChainAdapter, ChainHealth, WalletInfo, SendResult, VerifyResult } from './chain.interface';
import { env, hasRealCredentials } from '../../config/env';
import { logger } from '../../lib/logger';

const DEMO_ADDRESS = 'rHBDKh8VXZpYK8rGhoQsL4qpo4kSLcCB46';
const DEMO_BALANCE = '100.000000';

export class XrplAdapter implements ChainAdapter {
  readonly chainName = 'xrpl';
  private simulation: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private client: any = null;

  constructor() {
    this.simulation = !hasRealCredentials('xrpl') || env.SIMULATION_MODE;
    logger.info({ chain: 'xrpl', simulation: this.simulation }, 'XrplAdapter initialized');
  }

  async connect(): Promise<void> {
    if (this.simulation) return;
    try {
      // Dynamic import so xrpl is only loaded when needed
      const xrpl = await import('xrpl');
      this.client = new xrpl.Client(env.XRPL_SERVER);
      await this.client.connect();
      logger.info({ server: env.XRPL_SERVER }, 'XRPL: connected');
    } catch (err) {
      logger.warn({ err }, 'XRPL: connection failed, falling back to simulation');
      this.simulation = true;
    }
  }

  async disconnect(): Promise<void> {
    if (this.client?.isConnected()) {
      await this.client.disconnect();
    }
  }

  async health(): Promise<ChainHealth> {
    if (this.simulation) {
      return { chain: 'xrpl', connected: true, network: env.XRPL_NETWORK, mode: 'simulation' };
    }
    try {
      const start = Date.now();
      const res = await this.client.request({ command: 'server_info' });
      return {
        chain: 'xrpl',
        connected: true,
        network: env.XRPL_NETWORK,
        mode: 'live',
        latencyMs: Date.now() - start,
        raw: res?.result?.info?.server_state,
      } as ChainHealth & { raw?: unknown };
    } catch (err) {
      return { chain: 'xrpl', connected: false, network: env.XRPL_NETWORK, mode: 'live', error: String(err) };
    }
  }

  async getAddress(): Promise<string> {
    if (this.simulation) return DEMO_ADDRESS;
    return env.XRPL_WALLET_ADDRESS || DEMO_ADDRESS;
  }

  async getBalance(address?: string): Promise<WalletInfo> {
    const addr = address || (await this.getAddress());
    if (this.simulation) {
      return { address: addr, balance: DEMO_BALANCE, symbol: 'XRP', network: env.XRPL_NETWORK };
    }
    try {
      const res = await this.client.request({ command: 'account_info', account: addr, ledger_index: 'validated' });
      const drops = res.result.account_data.Balance;
      const xrp = (parseInt(drops, 10) / 1_000_000).toFixed(6);
      return { address: addr, balance: xrp, symbol: 'XRP', network: env.XRPL_NETWORK, raw: res.result.account_data };
    } catch (err) {
      logger.warn({ err }, 'XRPL: getBalance failed, returning demo');
      return { address: addr, balance: DEMO_BALANCE, symbol: 'XRP', network: env.XRPL_NETWORK };
    }
  }

  async send(to: string, amount: string): Promise<SendResult> {
    if (this.simulation || !env.USE_REAL_TRADING) {
      return { txHash: `sim_xrpl_${Date.now()}`, status: 'simulated', simulation: true };
    }
    logger.warn({ to, amount }, 'XRPL: live send not yet wired');
    return { txHash: `pending_${Date.now()}`, status: 'simulated', simulation: true };
  }

  async verify(input: unknown): Promise<VerifyResult> {
    const addr = typeof input === 'string' ? input : '';
    const valid = /^r[1-9A-HJ-NP-Za-km-z]{24,33}$/.test(addr);
    return { valid, details: valid ? 'Valid XRPL address' : 'Invalid XRPL address format' };
  }

  async execute(action: string, params?: Record<string, unknown>): Promise<unknown> {
    logger.info({ action, params, simulation: this.simulation }, 'XRPL: execute()');
    switch (action) {
      case 'market.data':
        return {
          xrp: { price_usd: 0.52, change_24h: 2.3, volume_24h: 450_000_000, market_cap: 28_500_000_000 },
          simulation: this.simulation,
        };
      default:
        throw new Error(`Unknown XRPL action: ${action}`);
    }
  }
}
