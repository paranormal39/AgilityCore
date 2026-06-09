# Proof Server Integration Guide

## Responsibility Split

| Layer | Responsibility |
|---|---|
| **VaultChain Core** | API gateway, request routing, auth, response envelope |
| **Proof Adapter** (`src/proof/`) | Translates Core requests to proof server protocol |
| **Midnight Proof Server** | Actual ZK circuit execution, proof generation |
| **Midnight Network** | On-chain verification and contract state updates |

**VaultChain Core never generates proofs directly.** It delegates through the adapter.

## Architecture

```
Application
    ↓  POST /api/v1/agility/proof/create
VaultChain Core
    ↓  proofAdapter.generate(request)
src/proof/midnight-proof.adapter.ts
    ↓  POST http://<proof-server>/prove
Midnight Proof Server  (external process)
    ↓  ZK circuit execution
Midnight Network
```

## Running Locally

The Midnight Proof Server is a separate process provided by the Midnight SDK. VaultChain Core connects to it via HTTP.

```bash
# Set the proof server URL
MIDNIGHT_PROOF_SERVER_URL=http://localhost:6300
```

Without this env var, the proof adapter runs in **simulation mode** — returning placeholder proof hashes. This allows the entire platform to function for development and testing without a real proof server.

## Interface

```typescript
interface ProofAdapter {
  status(): Promise<ProofServerStatus>
  generate(request: ProofRequest): Promise<ProofResult>
  verify(proofHash: string, inputs?: Record<string, unknown>): Promise<ProofResult>
}

interface ProofRequest {
  type: 'membership' | 'governance' | 'treasury' | 'custom'
  inputs: Record<string, unknown>
  contractAddress?: string
}

interface ProofResult {
  valid: boolean
  proofHash?: string
  nullifier?: string
  publicInputs?: unknown[]
  simulation: boolean
  error?: string
}
```

## Proof Server Status

The `/health` endpoint includes proof server connectivity:

```json
{
  "proofServer": {
    "connected": false,
    "url": "http://localhost:6300",
    "mode": "simulation"
  }
}
```

## Adding a New Proof Adapter

Create `src/proof/mychain-proof.adapter.ts` implementing `ProofAdapter` from `src/proof/proof.interface.ts`. No changes to core routes required.

## Deployed Midnight Contracts

The following contracts are already deployed on Midnight TestNet and used by the proof layer:

| Contract | Address |
|---|---|
| ZK Guild Gate | `02003adbb41861f75f18482c9bcf9d1ffee56bd9bc96ab725f9daafcf6dfc1828f5b` |
| DAO Token V2 | `0200024e1490a95776ceb4c6d58539d6877e55ae692d761e135148fe6c8779741466` |
| DAO Treasury | `0200ee41fb3523f2e08fc3fe314353a9902d6d47cf0525ec99c6790b4587df190578` |
| DAO Governance | `02003f8e2a8b2724669742c076fa2f8112f29bd6100c4753802afc3ee2fae5451817` |

Full specs: see original repo `docs/midnight-contracts-spec.md`.
