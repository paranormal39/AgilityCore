# Chain Adapter Guide

VaultChain Core uses an **adapter pattern** so new blockchains can be added with minimal changes to the core platform.

## Interface

Every chain adapter implements `ChainAdapter` from `src/adapters/chains/chain.interface.ts`:

```typescript
interface ChainAdapter {
  readonly chainName: string
  connect(): Promise<void>
  disconnect(): Promise<void>
  health(): Promise<ChainHealth>
  getAddress(): Promise<string>
  getBalance(address?: string): Promise<WalletInfo>
  send(to: string, amount: string, options?: Record<string, unknown>): Promise<SendResult>
  verify(input: unknown): Promise<VerifyResult>
  execute(action: string, params?: Record<string, unknown>): Promise<unknown>
}
```

## Existing Adapters

| Adapter | File | Chain | Live credential env var |
|---|---|---|---|
| `MidnightAdapter` | `midnight.adapter.ts` | Midnight TestNet | `MIDNIGHT_WALLET_SEED` |
| `XrplAdapter` | `xrpl.adapter.ts` | XRPL | `XRPL_WALLET_SEED` |
| `XahauAdapter` | `xahau.adapter.ts` | Xahau (Hooks) | `XAHAU_WALLET_SEED` |
| `CardanoAdapter` | `cardano.adapter.ts` | Cardano (Blockfrost) | `BLOCKFROST_API_KEY` |

## Adding a New Chain

### 1. Create the adapter file

```
src/adapters/chains/mychain.adapter.ts
```

```typescript
import { ChainAdapter, ChainHealth, WalletInfo, SendResult, VerifyResult } from './chain.interface';
import { env } from '../../config/env';
import { logger } from '../../lib/logger';

export class MyChainAdapter implements ChainAdapter {
  readonly chainName = 'mychain';
  private simulation: boolean;

  constructor() {
    this.simulation = !process.env.MYCHAIN_WALLET_SEED || env.SIMULATION_MODE;
    logger.info({ chain: 'mychain', simulation: this.simulation }, 'MyChainAdapter initialized');
  }

  async connect(): Promise<void> { /* establish WS/HTTP connection */ }
  async disconnect(): Promise<void> { /* close connection */ }

  async health(): Promise<ChainHealth> {
    return { chain: 'mychain', connected: true, network: 'mainnet', mode: this.simulation ? 'simulation' : 'live' };
  }

  async getAddress(): Promise<string> {
    return this.simulation ? 'demo_address' : process.env.MYCHAIN_WALLET_ADDRESS || '';
  }

  async getBalance(address?: string): Promise<WalletInfo> {
    const addr = address || await this.getAddress();
    if (this.simulation) return { address: addr, balance: '100.0', symbol: 'MYC', network: 'mainnet' };
    // live call here
    return { address: addr, balance: '0', symbol: 'MYC', network: 'mainnet' };
  }

  async send(to: string, amount: string): Promise<SendResult> {
    if (this.simulation) return { txHash: `sim_mychain_${Date.now()}`, status: 'simulated', simulation: true };
    // live send here
    return { txHash: '', status: 'submitted', simulation: false };
  }

  async verify(input: unknown): Promise<VerifyResult> {
    return { valid: typeof input === 'string' && input.length > 0 };
  }

  async execute(action: string, params?: Record<string, unknown>): Promise<unknown> {
    switch (action) {
      case 'my.action': return { result: 'demo', simulation: this.simulation };
      default: throw new Error(`Unknown MyChain action: ${action}`);
    }
  }
}
```

### 2. Register in the adapter index

In `src/adapters/chains/index.ts`:

```typescript
import { MyChainAdapter } from './mychain.adapter';

export type ChainName = 'midnight' | 'xrpl' | 'xahau' | 'cardano' | 'mychain';

adapters.set('mychain', new MyChainAdapter());
```

### 3. Add env var to config

In `src/config/env.ts`, add the credential variable to the Zod schema and update `hasRealCredentials()`.

In `.env.example`, document the new variable.

### 4. No other changes required

Existing routes and the agent execute endpoint automatically support the new chain via the `chain` parameter.

---

## Simulation Mode

Every adapter checks two conditions to decide whether to use live or simulation mode:

1. `env.SIMULATION_MODE === true` — global override
2. Missing/placeholder credentials — per-adapter fallback

Both must be false (and credentials must be real) to execute live transactions.

`USE_REAL_TRADING=true` is additionally required for `send()` on any adapter.

---

## Health Reporting

`GET /health` calls `adapter.health()` on all registered adapters and returns the aggregate. Agents and monitoring tools should poll this endpoint.
