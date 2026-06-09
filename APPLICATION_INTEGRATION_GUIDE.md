# Application Integration Guide

Each downstream application connects to VaultChain Core via its namespaced API. All namespaces follow the same auth and response envelope patterns.

---

## Common Patterns

### Base URL
```
http://localhost:3000             # local
https://vaultchain-core.up.railway.app  # production
```

### Auth
```
Authorization: Bearer <API_KEY>
```

### Response Envelope
```json
{
  "success": true,
  "data": { ... },
  "meta": { "simulation": true, "timestamp": "...", "requestId": "..." }
}
```

### Error Envelope
```json
{
  "success": false,
  "error": { "code": "VALIDATION_ERROR", "message": "...", "details": { ... } }
}
```

---

## VoteChain — `/api/v1/votechain`

**Purpose:** On-chain voting beyond the DAO core.

| Endpoint | Status | Notes |
|---|---|---|
| `POST /proposal/create` | Contract defined | Requires `title`, `description` |
| `POST /proposal/vote` | Contract defined | Requires `proposalId`, `vote` |
| `POST /proposal/delegate` | Contract defined | Requires `proposalId`, `delegateTo` |
| `GET /proposal/results` | Contract defined | Returns placeholder until implemented |

**Connection example:**
```js
const res = await fetch('https://vaultchain-core.up.railway.app/api/v1/votechain/proposal/create', {
  method: 'POST',
  headers: { Authorization: 'Bearer <key>', 'Content-Type': 'application/json' },
  body: JSON.stringify({ title: 'Feature Vote', description: 'Vote on feature X' })
});
```

---

## NFT Marketplace — `/api/v1/marketplace`

**Purpose:** XRPL/Midnight NFT mint, list, buy, private offers, burn-to-mint.

| Endpoint | Status |
|---|---|
| `POST /nft/mint` | Contract defined |
| `POST /nft/list` | Contract defined |
| `POST /nft/buy` | Contract defined |
| `POST /nft/private-offer` | Contract defined |
| `POST /nft/private-auction` | Contract defined |
| `POST /nft/burn-to-mint` | Contract defined |

**Connection example:**
```js
await fetch('.../api/v1/marketplace/nft/mint', {
  method: 'POST',
  headers: { Authorization: 'Bearer <key>', 'Content-Type': 'application/json' },
  body: JSON.stringify({ name: 'Guild Badge #001', metadata: { rarity: 'legendary' } })
});
```

---

## Agility — `/api/v1/agility`

**Purpose:** ZK credential issuance and proof verification layer.

| Endpoint | Status |
|---|---|
| `POST /proof/create` | Contract defined (delegates to proof server) |
| `POST /proof/verify` | Contract defined |
| `GET /credential/status` | Contract defined |

---

## Kingdom of Gold — `/api/v1/kog`

**Purpose:** In-game asset minting, upgrades, and quest rewards.

| Endpoint | Status |
|---|---|
| `POST /asset/mint` | Contract defined |
| `POST /asset/upgrade` | Contract defined |
| `POST /quest/reward` | Contract defined |

---

## Whale Watcher — `/api/v1/whalewatcher`

**Purpose:** On-chain wallet analysis and market signal detection.

| Endpoint | Status | Notes |
|---|---|---|
| `GET /wallet/analyze?address=<addr>&chain=xrpl` | **Live** (simulation) | Returns balance + risk score |
| `GET /market/signals` | **Live** (simulation) | Returns XRPL market snapshot |

**Connection example:**
```js
const res = await fetch('.../api/v1/whalewatcher/market/signals');
const { data } = await res.json();
console.log(data.marketSnapshot); // XRP price, volume, etc.
```

---

## Implementing a New Application

1. Add a new router at `src/api/routes/apps/myapp.route.ts`
2. Mount it in `src/app.ts`: `app.use('/api/v1/myapp', myappRouter)`
3. Add paths to the OpenAPI spec in `src/api/swagger.ts`
4. Document the namespace in this file

No changes required to core wallet/DAO/agent routes.
