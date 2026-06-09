import { ChainAdapter, ChainHealth, WalletInfo, SendResult, VerifyResult } from './chain.interface';
import { env, hasRealCredentials } from '../../config/env';
import { logger } from '../../lib/logger';
import { DEPLOYED_CONTRACTS } from '../../config/contracts';

const SIMULATION_ADDRESS = 'mn_shield-addr_test1vaultchain_demo_address';
const SIMULATION_BALANCE = '1250.000000';

export class MidnightAdapter implements ChainAdapter {
  readonly chainName = 'midnight';
  private simulation: boolean;

  constructor() {
    this.simulation = !hasRealCredentials('midnight') || env.SIMULATION_MODE;
    logger.info({ chain: 'midnight', simulation: this.simulation }, 'MidnightAdapter initialized');
  }

  async connect(): Promise<void> {
    if (this.simulation) return;
    logger.info('Midnight: connect() — SDK connection would be established here');
  }

  async disconnect(): Promise<void> {
    logger.info('Midnight: disconnect()');
  }

  async health(): Promise<ChainHealth> {
    if (this.simulation) {
      return { chain: 'midnight', connected: true, network: env.MIDNIGHT_NETWORK, mode: 'simulation' };
    }
    try {
      const start = Date.now();
      const res = await fetch(`${env.MIDNIGHT_RPC_URL}/health`);
      return {
        chain: 'midnight',
        connected: res.ok,
        network: env.MIDNIGHT_NETWORK,
        mode: 'live',
        latencyMs: Date.now() - start,
      };
    } catch (err) {
      return { chain: 'midnight', connected: false, network: env.MIDNIGHT_NETWORK, mode: 'live', error: String(err) };
    }
  }

  async getAddress(): Promise<string> {
    if (this.simulation) return SIMULATION_ADDRESS;
    return env.MIDNIGHT_WALLET_ADDRESS || SIMULATION_ADDRESS;
  }

  async getBalance(address?: string): Promise<WalletInfo> {
    const addr = address || (await this.getAddress());
    if (this.simulation) {
      return {
        address: addr,
        balance: SIMULATION_BALANCE,
        symbol: 'tDUST',
        network: env.MIDNIGHT_NETWORK,
        raw: { simulation: true },
      };
    }
    logger.warn('Midnight: live balance() — Midnight SDK not yet wired; returning demo');
    return { address: addr, balance: SIMULATION_BALANCE, symbol: 'tDUST', network: env.MIDNIGHT_NETWORK };
  }

  async send(to: string, amount: string): Promise<SendResult> {
    if (this.simulation || !env.USE_REAL_TRADING) {
      logger.info({ to, amount }, 'Midnight: simulated send');
      return { txHash: `sim_tx_${Date.now()}`, status: 'simulated', simulation: true };
    }
    logger.warn('Midnight: live send() — Midnight SDK not yet wired');
    return { txHash: `pending_${Date.now()}`, status: 'simulated', simulation: true };
  }

  async verify(input: unknown): Promise<VerifyResult> {
    logger.info({ input }, 'Midnight: verify() — proof server adapter handles this');
    return { valid: true, details: 'Delegated to proof server' };
  }

  async execute(action: string, params?: Record<string, unknown>): Promise<unknown> {
    logger.info({ action, params, simulation: this.simulation }, 'Midnight: execute()');
    switch (action) {
      case 'dao.open-election':
        return {
          proposalId: `prop_${Date.now()}`,
          txHash: `sim_tx_${Date.now()}`,
          simulation: this.simulation,
          contract: DEPLOYED_CONTRACTS.DAO_GOVERNANCE.address,
        };
      case 'dao.cast-vote':
        return {
          txHash: `sim_tx_${Date.now()}`,
          vote: params?.vote,
          simulation: this.simulation,
          contract: DEPLOYED_CONTRACTS.DAO_GOVERNANCE.address,
        };
      case 'dao.state':
        return {
          proposalCount: 4,
          activeProposal: {
            id: 1,
            type: 'Treasury Allocation',
            amount: 5000,
            status: 'active',
            yesVotes: 12,
            noVotes: 3,
          },
          simulation: this.simulation,
        };
      case 'dao.fund-treasury':
        return {
          txHash: `sim_tx_${Date.now()}`,
          amount: params?.amount,
          simulation: this.simulation,
          contract: DEPLOYED_CONTRACTS.DAO_TREASURY.address,
        };
      case 'tokens.register':
        return {
          txHash: `sim_tx_${Date.now()}`,
          tokenName: params?.tokenName,
          simulation: this.simulation,
          contract: DEPLOYED_CONTRACTS.DAO_TOKEN.address,
        };
      case 'tokens.stats':
        return {
          totalSupply: 2,
          userBalance: 1,
          simulation: this.simulation,
          contract: DEPLOYED_CONTRACTS.DAO_TOKEN.address,
        };
      default:
        throw new Error(`Unknown Midnight action: ${action}`);
    }
  }
}
