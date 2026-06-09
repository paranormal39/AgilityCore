# VaultChain Core

> Standalone platform infrastructure layer — blockchain API gateway, agent registry, and cross-chain adapter system for the VaultChain ecosystem.

## Architecture

```
Mothra (Governance Agent)
Future Agents / Third-Party Agents
        ↓  POST /api/v1/agents/:name/execute
VaultChain Core  (this service)
  ├── Chain Adapters  (Midnight · XRPL · Xahau · Cardano)
  ├── Proof Layer     (Midnight Proof Server interface)
  └── Agent Registry  (SQLite — persistent per-agent API keys)
        ↓
VoteChain · NFT Marketplace · Agility · Kingdom of Gold · Whale Watcher
```

**Rules:**
- VaultChain Core **executes** actions
- Agents **decide** what to execute
- Applications **consume** namespaced APIs
- Chains are accessed **only through adapters**

---

## Quick Start

```bash
git clone <this-repo>
cd vaultchain-core
npm install

# Copy env template and fill in your values
cp .env.example .env
# At minimum set ADMIN_API_KEY

npm run dev        # development (tsx watch)
npm run build      # compile TypeScript
npm start          # run compiled dist/
npm test           # vitest suite
```

**Local URLs:**
- Swagger UI:   http://localhost:3000/docs
- Health:       http://localhost:3000/health
- OpenAPI JSON: http://localhost:3000/openapi.json

---

## Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `PORT` | No | `3000` | HTTP port |
| `NODE_ENV` | No | `development` | Environment |
| `ADMIN_API_KEY` | **Yes** | — | Master admin key for agent registration |
| `SIMULATION_MODE` | No | `true` | All chains use demo data |
| `USE_REAL_TRADING` | No | `false` | Enable live sends (requires credentials) |
| `CORS_ORIGINS` | No | `localhost:5173,localhost:3000` | Allowed CORS origins |
| `DATABASE_URL` | No | `./data/registry.db` | SQLite path (`:memory:` for tests) |
| `MIDNIGHT_WALLET_SEED` | No | — | Enables live Midnight adapter |
| `XRPL_WALLET_SEED` | No | — | Enables live XRPL adapter |
| `XAHAU_WALLET_SEED` | No | — | Enables live Xahau adapter |
| `BLOCKFROST_API_KEY` | No | — | Enables live Cardano adapter |
| `MIDNIGHT_PROOF_SERVER_URL` | No | — | Connects to external proof server |

See `.env.example` for full reference.

---

## API Overview

### Core Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/health` | None | Platform + adapter health |
| GET | `/wallet/address` | None | Midnight wallet address |
| GET | `/wallet/balance` | None | Midnight wallet balance |
| GET | `/user/balance` | None | User balance (optional address query param) |
| GET | `/treasury/balance` | None | DAO treasury balance |
| POST | `/wallet/send` | Bearer | Send tDUST (10/min rate limit) |
| GET | `/dao/state` | None | Current DAO governance state |
| POST | `/dao/open-election` | Bearer | Create proposal |
| POST | `/dao/cast-vote` | Bearer | Cast yes/no vote |
| POST | `/dao/fund-treasury` | Bearer | Fund treasury |
| POST | `/wallet/tokens/register` | Bearer | Register DAO token |
| GET | `/wallet/tokens/stats` | None | Token supply stats |

### Agent Endpoints (`/agents`)

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/agents/register` | Admin | Register agent (returns API key) |
| GET | `/agents` | None | List all agents |
| GET | `/agents/:name` | None | Get agent metadata |
| POST | `/agents/:name/execute` | Bearer | Execute action via agent |
| POST | `/agents/mothra/proposal` | Bearer | Mothra — create proposal |
| POST | `/agents/mothra/analyze` | Bearer | Mothra — multi-chain analysis |

### Application Namespaces

| Namespace | Base Path | Status |
|---|---|---|
| VoteChain | `/api/v1/votechain` | Contract defined |
| NFT Marketplace | `/api/v1/marketplace` | Contract defined |
| Agility | `/api/v1/agility` | Contract defined |
| Kingdom of Gold | `/api/v1/kog` | Contract defined |
| Whale Watcher | `/api/v1/whalewatcher` | Partially live (balance/market) |

---

## Authentication

```
Authorization: Bearer <API_KEY>
```

- **Admin key** (`ADMIN_API_KEY`): full access, agent registration
- **Agent key** (`vc_agent_...`): issued on `POST /agents/register`, scoped to execute actions

---

## Chain Adapter Overview

Each chain has an adapter in `src/adapters/chains/` implementing `ChainAdapter`:

```typescript
interface ChainAdapter {
  connect(): Promise<void>
  health(): Promise<ChainHealth>
  getAddress(): Promise<string>
  getBalance(address?: string): Promise<WalletInfo>
  send(to, amount, options?): Promise<SendResult>
  verify(input): Promise<VerifyResult>
  execute(action, params?): Promise<unknown>
}
```

**Simulation mode** activates automatically when credentials are absent. Set `SIMULATION_MODE=false` and provide wallet seeds to switch to live mode.

See `CHAIN_ADAPTER_GUIDE.md` for adding new chains.

---

## Proof Server Overview

VaultChain Core does **not** embed ZK proof generation. It delegates to an external Midnight Proof Server via `src/proof/midnight-proof.adapter.ts`.

```
Application → VaultChain Core → Proof Adapter → Midnight Proof Server → Midnight Network
```

Set `MIDNIGHT_PROOF_SERVER_URL` to enable. Without it, the proof layer runs in simulation mode returning placeholder hashes.

See `PROOF_SERVER_GUIDE.md` for details.

---

## Railway Deployment

### Variables to set in Railway dashboard

```
PORT=3000
NODE_ENV=production
ADMIN_API_KEY=<your_secure_key>
SIMULATION_MODE=true
DATABASE_URL=./data/registry.db
CORS_ORIGINS=https://your-frontend.up.railway.app
```

Add wallet seeds when ready to go live.

### Build & Start

```
Build:  docker build -t vaultchain-core .
Start:  node dist/index.js
```

Railway auto-detects the `Dockerfile`. Connect repo → deploy → done.

**Expected URLs:**
```
https://vaultchain-core.up.railway.app/health
https://vaultchain-core.up.railway.app/docs
https://vaultchain-core.up.railway.app/openapi.json
```

---

## Agent Onboarding

See `AGENT_ONBOARDING_GUIDE.md`.

## Application Integration

See `APPLICATION_INTEGRATION_GUIDE.md`.
