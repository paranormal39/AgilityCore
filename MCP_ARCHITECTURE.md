# MCP Architecture — VaultChain Core Discovery

Source: https://github.com/paranormal39/vaultchain  
Extracted: June 2026

---

## Folder Structure (Source Repo)

```
vaultchain/
├── src/
│   ├── agents/                    # AdaAgent.js · MatthewAgent.js
│   ├── config/
│   │   └── endpoints.js           # Centralized URLs + network config (ESM)
│   ├── contracts/
│   │   └── deployed-contracts.js  # Live Midnight contract addresses + ABIs
│   ├── services/
│   │   ├── MidnightContractService.js   # Calls MCP endpoints, maps to contract functions
│   │   ├── CardanoService.js            # Blockfrost REST API + demo fallback
│   │   ├── XRPLService.js               # xrpl v4 WebSocket client + demo fallback
│   │   ├── XahauHooksService.js         # Xahau WASM hooks + demo fallback
│   │   └── OnChainDAOService-multichain.js  # Orchestrates all 4 chain services
│   └── utils/
│       └── security.js            # sanitizeInput, validateAddress, maskSecret, rateGuard, isRealApiKey
├── midnight-mcp-server/           # TypeScript + Express 5 MCP server (PRIMARY EXTRACT TARGET)
├── eliza-agent/                   # ElizaOS agent cluster (Matthew, Xara, Ada)
├── evernode/                      # HotPocket deployment Dockerfiles + config
├── docs/
│   └── midnight-contracts-spec.md
├── scripts/
│   ├── deploy-zk-nft.js
│   └── test-nft-system.js
├── .env.example
├── SECURITY.md
└── start-complete.js              # Orchestrates all 3 services (ports 3000, 3001-3003, 5173)
```

---

## Current MCP Server Responsibilities (`midnight-mcp-server/`)

The MCP server is a **TypeScript + Express 5** HTTP server running on port **3000**.

### Current Endpoints (pre-extraction)

| Method | Path                       | Description                                  |
|--------|----------------------------|----------------------------------------------|
| GET    | `/health`                  | Service health check                         |
| GET    | `/wallet/address`          | Midnight wallet address                      |
| GET    | `/wallet/balance`          | Midnight wallet balance (tDUST)              |
| GET    | `/user/balance`            | User-specific balance                        |
| GET    | `/treasury/balance`        | DAO Treasury balance                         |
| POST   | `/wallet/send`             | Send tDUST (rate-limited: 10/min)            |
| POST   | `/dao/open-election`       | Create DAO proposal on Midnight Governance   |
| POST   | `/dao/cast-vote`           | Cast yes/no vote on active proposal          |
| GET    | `/dao/state`               | Current DAO proposal state                   |
| POST   | `/dao/fund-treasury`       | Fund DAO Treasury contract                   |
| POST   | `/wallet/tokens/register`  | Register token in DAO Token contract         |
| GET    | `/wallet/tokens/stats`     | Token supply stats from DAO Token contract   |

### Security (already in MCP server)
- `helmet` — CSP, HSTS, X-Frame-Options
- CORS whitelist via `CORS_ORIGINS` env var
- Rate limiting: 60 req/min global, 10 req/min on `POST /wallet/send`
- Body size cap: 10 kB
- Input sanitization
- No secrets in source (all from env)

---

## Deployed Midnight Contracts

| Contract           | Address                                                            | Status   |
|--------------------|--------------------------------------------------------------------|----------|
| ZK Guild Gate      | `02003adbb41861f75f18482c9bcf9d1ffee56bd9bc96ab725f9daafcf6dfc1828f5b` | DEPLOYED |
| DAO Token V2       | `0200024e1490a95776ceb4c6d58539d6877e55ae692d761e135148fe6c8779741466` | DEPLOYED |
| DAO Treasury       | `0200ee41fb3523f2e08fc3fe314353a9902d6d47cf0525ec99c6790b4587df190578` | DEPLOYED |
| DAO Governance     | `02003f8e2a8b2724669742c076fa2f8112f29bd6100c4753802afc3ee2fae5451817` | DEPLOYED |
| DAO Treasury Simple| `0200ee41fb3523f2e08fc3fe314353a9902d6d47cf0525ec99c6790b4587df190578` | DEPLOYED |

### Contract Function Map

**DAO Token**: `initialize`, `addToken`, `addMultipleTokens`, `getTotalSupply`, `getAdmin`  
**DAO Treasury**: `initializeTreasury`, `addEmergencyFunds`, `addDevelopmentFunds`, `spendEmergencyFunds`, `reallocateFunds`, `getTreasuryBalance`, `getAdmin`  
**DAO Governance**: `setupGovernance`, `createProposal`, `castYesVote`, `castNoVote`, `finalizeProposal`, `getCurrentProposal`, `getVoteCounts`, `getProposalCount`  
**ZK Guild Gate**: `joinGuildPrivate`, `joinGuildTransparent`, `verifyNFTOwnership`, `isNullifierUsed`, `getMemberCount`

---

## Chain Integrations

### Midnight
- SDK: `@midnight-ntwrk/*` packages
- Network: TestNet (`https://rpc.midnight.network`)
- Auth: `MIDNIGHT_WALLET_PRIVATE_KEY`
- Proof server: external, separate process

### XRPL
- Package: `xrpl` v4 (WebSocket client)
- Server: `wss://xrplcluster.com/` (mainnet) / `wss://s.altnet.rippletest.net:51233/` (testnet)
- Auth: `XRPL_WALLET_SEED`
- Demo fallback: yes (auto-detects missing seed)

### Xahau
- Package: `xrpl` v4 (Xahau-compatible)
- Server: `wss://xahau.network/` (mainnet) / `wss://xahau-test.net/` (testnet)
- Auth: `XAHAU_WALLET_SEED`
- Features: WASM Hooks (TREASURY_GUARD, MEMBERSHIP_GATE, FEE_ROUTER)
- Demo fallback: yes

### Cardano
- API: Blockfrost REST
- Network: preprod testnet / mainnet
- Auth: `BLOCKFROST_API_KEY`
- Demo fallback: yes (auto-detects missing API key)

---

## Proof Server Integrations

The Midnight SDK requires a separate **proof server** process to generate ZK proofs.
- The MCP server calls it via SDK internally
- Not directly HTTP-callable from outside
- VaultChain Core wraps this behind `src/proof/midnight-proof.adapter.ts`
- **Proof server is not embedded** — it runs as a sidecar

---

## Required Environment Variables

```env
# Core
PORT=3000
NODE_ENV=production
API_KEY=
ADMIN_API_KEY=
SIMULATION_MODE=true
USE_REAL_TRADING=false
CORS_ORIGINS=http://localhost:5173,http://localhost:3000

# Midnight
MIDNIGHT_RPC_URL=https://rpc.midnight.network
MIDNIGHT_NETWORK=testnet
MIDNIGHT_WALLET_PRIVATE_KEY=
MIDNIGHT_WALLET_ADDRESS=
MIDNIGHT_WALLET_SEED=

# XRPL
XRPL_SERVER=wss://xrplcluster.com/
XRPL_NETWORK=mainnet
XRPL_WALLET_SEED=
XRPL_WALLET_ADDRESS=

# Xahau
XAHAU_SERVER=wss://xahau.network/
XAHAU_TESTNET=wss://xahau-test.net/
XAHAU_NETWORK=testnet
XAHAU_WALLET_SEED=
XAHAU_WALLET_ADDRESS=

# Cardano
BLOCKFROST_API_KEY=
BLOCKFROST_URL=https://cardano-preprod.blockfrost.io/api/v0
CARDANO_NETWORK=testnet
ADA_WALLET_MNEMONIC=

# Registry
DATABASE_URL=sqlite:./data/registry.db

# Optional
BIRDEYE_API_KEY=
COINGECKO_API_KEY=
DEXSCREENER_API_KEY=
```

---

## Service Ports (original monorepo)

| Service          | Port |
|------------------|------|
| Frontend (Vite)  | 5173 |
| MCP Server       | 3000 |
| Matthew Agent    | 3001 |
| Xara Agent       | 3002 |
| Ada Agent        | 3003 |

**VaultChain Core runs on port 3000 as a standalone service.**

---

## Agents (source)

| Agent   | File               | Chain     | Framework |
|---------|--------------------|-----------|-----------|
| Matthew | MatthewAgent.js    | Midnight  | Custom    |
| Xara    | (eliza-agent/)     | XRPL/Xahau| ElizaOS  |
| Ada     | AdaAgent.js        | Cardano   | Custom    |
| Mothra  | (new — governance) | All       | New       |

---

## Current Architecture (source)

```
React Frontend (5173)
    ↓ /api/mcp proxy
MCP Server (3000) ─── Midnight SDK ─── Midnight TestNet
                                        └── Deployed Contracts
    ↓ MidnightContractService
    ↓ (fetches /wallet/balance etc.)

Matthew Agent (3001) ─── Midnight SDK ─── Midnight TestNet
Xara Agent   (3002) ─── xrpl v4 ─────── XRPL / Xahau
Ada Agent    (3003) ─── Blockfrost ────── Cardano
```

---

## What Changes in VaultChain Core

```
Agents (Mothra, future)
    ↓ POST /api/v1/agents/:name/execute
VaultChain Core (vaultchain-core)
    ├── src/adapters/chains/  (midnight, xrpl, xahau, cardano)
    ├── src/proof/            (proof interface + midnight adapter)
    ├── src/registry/         (agent registry, SQLite)
    └── src/api/routes/       (wallet, dao, agents, apps)
         ↓
Downstream Apps (VoteChain, Marketplace, Agility, KoG, WhaleWatcher)
```
