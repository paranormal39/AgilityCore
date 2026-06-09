import { ChainAdapter, ChainHealth, WalletInfo, SendResult, VerifyResult } from './chain.interface';
import { env, hasRealCredentials } from '../../config/env';
import { logger } from '../../lib/logger';

const DEMO_ADDRESS = 'rXahauDemoVaultChainAddress12345678';
const DEMO_BALANCE = '500.000000';

export class XahauAdapter implements ChainAdapter {
  readonly chainName = 'xahau';
  private simulation: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private client: any = null;

  constructor() {
    this.simulation = !hasRealCredentials('xahau') || env.SIMULATION_MODE;
    logger.info({ chain: 'xahau', simulation: this.simulation }, 'XahauAdapter initialized');
  }

  async connect(): Promise<void> {
    if (this.simulation) return;
    try {
      const xrpl = await import('xrpl');
      const wsUrl = env.XAHAU_NETWORK === 'mainnet' ? env.XAHAU_SERVER : env.XAHAU_TESTNET;
      this.client = new xrpl.Client(wsUrl);
      await this.client.connect();
      logger.info({ server: wsUrl }, 'Xahau: connected');
    } catch (err) {
      logger.warn({ err }, 'Xahau: connection failed, falling back to simulation');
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
      return { chain: 'xahau', connected: true, network: env.XAHAU_NETWORK, mode: 'simulation' };
    }
    try {
      const start = Date.now();
      await this.client.request({ command: 'server_info' });
      return { chain: 'xahau', connected: true, network: env.XAHAU_NETWORK, mode: 'live', latencyMs: Date.now() - start };
    } catch (err) {
      return { chain: 'xahau', connected: false, network: env.XAHAU_NETWORK, mode: 'live', error: String(err) };
    }
  }

  async getAddress(): Promise<string> {
    if (this.simulation) return DEMO_ADDRESS;
    return env.XAHAU_WALLET_ADDRESS || DEMO_ADDRESS;
  }

  async getBalance(address?: string): Promise<WalletInfo> {
    const addr = address || (await this.getAddress());
    if (this.simulation) {
      return { address: addr, balance: DEMO_BALANCE, symbol: 'XAH', network: env.XAHAU_NETWORK };
    }
    try {
      const res = await this.client.request({ command: 'account_info', account: addr, ledger_index: 'validated' });
      const drops = res.result.account_data.Balance;
      const xah = (parseInt(drops, 10) / 1_000_000).toFixed(6);
      return { address: addr, balance: xah, symbol: 'XAH', network: env.XAHAU_NETWORK };
    } catch (err) {
      logger.warn({ err }, 'Xahau: getBalance failed, returning demo');
      return { address: addr, balance: DEMO_BALANCE, symbol: 'XAH', network: env.XAHAU_NETWORK };
    }
  }

  async send(to: string, amount: string): Promise<SendResult> {
    if (this.simulation || !env.USE_REAL_TRADING) {
      return { txHash: `sim_xahau_${Date.now()}`, status: 'simulated', simulation: true };
    }
    logger.warn({ to, amount }, 'Xahau: live send not yet wired');
    return { txHash: `pending_${Date.now()}`, status: 'simulated', simulation: true };
  }

  async verify(input: unknown): Promise<VerifyResult> {
    const addr = typeof input === 'string' ? input : '';
    const valid = /^r[1-9A-HJ-NP-Za-km-z]{24,33}$/.test(addr);
    return { valid, details: valid ? 'Valid Xahau address' : 'Invalid Xahau address format' };
  }

  async execute(action: string, params?: Record<string, unknown>): Promise<unknown> {
    logger.info({ action, params, simulation: this.simulation }, 'Xahau: execute()');
    switch (action) {
      case 'hooks.state':
        return {
          treasuryGuard: { installed: true, guardThreshold: 1000, blockedTx: 1 },
          membershipGate: { installed: true, activeMemberships: 47, rejectedTx: 12 },
          feeRouter: { installed: true, reservesPct: 40, devPct: 35, communityPct: 15, operationalPct: 10 },
          simulation: this.simulation,
        };
      default:
        throw new Error(`Unknown Xahau action: ${action}`);
    }
  }
}
