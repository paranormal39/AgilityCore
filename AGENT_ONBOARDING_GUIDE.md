# Agent Onboarding Guide

This guide covers how to connect Mothra or any new agent to VaultChain Core.

---

## How Agents Connect to VaultChain Core

Agents communicate with VaultChain Core over HTTP. The platform acts as a stateless execution layer — agents make decisions and call Core to execute actions.

```
Agent Process
    ↓  HTTP  (Bearer <agent-api-key>)
VaultChain Core
    ↓
Chain Adapter (Midnight / XRPL / Xahau / Cardano)
```

---

## Step 1 — Register the Agent (Admin only)

```http
POST /agents/register
Authorization: Bearer <ADMIN_API_KEY>
Content-Type: application/json

{
  "agentName": "my-agent",
  "description": "My custom agent description",
  "capabilities": ["dao", "voting", "analysis"],
  "metadata": { "version": "1.0.0", "author": "you" }
}
```

**Response** (save the `apiKey` — it is only shown once):

```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "agentName": "my-agent",
    "description": "My custom agent description",
    "capabilities": ["dao", "voting", "analysis"],
    "apiKey": "vc_agent_9868ffc27965459c98fbb19965f6ff30",
    "createdAt": "2026-06-09T14:44:22.977Z",
    "active": true
  }
}
```

---

## Step 2 — Call VaultChain Core Actions

Use the issued `apiKey` as a Bearer token on all authenticated requests.

### Execute an action via the agent endpoint

```http
POST /agents/my-agent/execute
Authorization: Bearer vc_agent_9868ffc27965459c98fbb19965f6ff30
Content-Type: application/json

{
  "action": "dao.state",
  "chain": "midnight",
  "params": {}
}
```

**Response:**

```json
{
  "success": true,
  "data": {
    "agentName": "my-agent",
    "action": "dao.state",
    "chain": "midnight",
    "result": {
      "proposalCount": 4,
      "activeProposal": { "id": 1, "status": "active", "yesVotes": 12, "noVotes": 3 }
    }
  }
}
```

### Available actions by chain

**Midnight:**
- `dao.state` — current proposal state
- `dao.open-election` — create proposal (`params: { title, description, amount }`)
- `dao.cast-vote` — vote (`params: { proposalId, vote: "yes"|"no" }`)
- `dao.fund-treasury` — fund (`params: { amount, category? }`)
- `tokens.register` — register token (`params: { tokenName }`)
- `tokens.stats` — token supply

**XRPL:**
- `market.data` — XRP/Xahau price snapshot

**Xahau:**
- `hooks.state` — Hook installation status

**Cardano:**
- `stake.pools` — live stake pool list

---

## Connecting Mothra

Mothra has two dedicated endpoints:

```http
POST /agents/mothra/proposal
Authorization: Bearer <mothra-api-key>

{ "title": "Q3 Budget", "description": "Allocate 5000 tDUST", "amount": 5000 }
```

```http
POST /agents/mothra/analyze
Authorization: Bearer <mothra-api-key>

{ "target": "all" }
```

Mothra is pre-seeded in the registry on first boot. Retrieve its API key by re-running the register call with the admin key (or check the `data/registry.db` SQLite file).

---

## Authentication Reference

| Token type | Format | Used for |
|---|---|---|
| Admin key | `ADMIN_API_KEY` env value | Registering agents, admin routes |
| Agent key | `vc_agent_<uuid_no_hyphens>` | All agent execute calls |

All protected endpoints require `Authorization: Bearer <token>`.

---

## Listing Registered Agents

```http
GET /agents
```

```json
{
  "success": true,
  "data": {
    "agents": [
      { "agentName": "mothra", "capabilities": ["dao", "voting", "analysis", "governance"], "active": true }
    ],
    "count": 1
  }
}
```

---

## Error Codes

| Code | HTTP | Meaning |
|---|---|---|
| `UNAUTHORIZED` | 401 | Missing or empty Bearer token |
| `FORBIDDEN` | 403 | Admin key required |
| `AGENT_NOT_FOUND` | 404 | Agent name not registered |
| `AGENT_EXISTS` | 409 | Agent name already registered |
| `VALIDATION_ERROR` | 400 | Request body failed schema validation |
| `RATE_LIMITED` | 429 | Too many requests |
