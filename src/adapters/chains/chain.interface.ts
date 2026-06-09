export interface ChainHealth {
  chain: string;
  connected: boolean;
  network: string;
  mode: 'live' | 'simulation';
  latencyMs?: number;
  error?: string;
}

export interface WalletInfo {
  address: string;
  balance: string;
  symbol: string;
  network: string;
  raw?: unknown;
}

export interface SendResult {
  txHash: string;
  status: 'submitted' | 'simulated' | 'failed';
  simulation: boolean;
}

export interface VerifyResult {
  valid: boolean;
  details?: string;
}

export interface ChainAdapter {
  readonly chainName: string;
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  health(): Promise<ChainHealth>;
  getAddress(): Promise<string>;
  getBalance(address?: string): Promise<WalletInfo>;
  send(to: string, amount: string, options?: Record<string, unknown>): Promise<SendResult>;
  verify(input: unknown): Promise<VerifyResult>;
  execute(action: string, params?: Record<string, unknown>): Promise<unknown>;
}
