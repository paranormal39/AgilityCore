# Agent Registry

VaultChain Core maintains a persistent SQLite registry of all registered agents.

## Storage

- **File:** `data/registry.db` (configurable via `DATABASE_URL`)
- **Engine:** better-sqlite3 (synchronous, no external service required)
- **Railway:** mount a Railway volume at `/app/data` to persist across deploys

## Schema

```sql
CREATE TABLE agents (
  id          TEXT PRIMARY KEY,          -- UUID
  agent_name  TEXT UNIQUE NOT NULL,      -- lowercase, alphanumeric + hyphens
  description TEXT NOT NULL,
  capabilities TEXT NOT NULL,            -- JSON array
  api_key     TEXT UNIQUE NOT NULL,      -- vc_agent_<32hex>
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL,
  active      INTEGER NOT NULL DEFAULT 1,
  metadata    TEXT                       -- JSON object, optional
)
```

## Pre-seeded Agents

| Agent | Capabilities | Auto-seeded |
|---|---|---|
| `mothra` | dao, voting, analysis, governance | ✅ On first boot |

## Per-Agent API Keys

Each agent receives a unique key on registration:

```
vc_agent_9868ffc27965459c98fbb19965f6ff30
```

Keys are shown **once** at registration and stored as plain text in SQLite. Rotate by de-activating and re-registering the agent (admin only).

## API

| Endpoint | Auth | Description |
|---|---|---|
| `POST /agents/register` | Admin key | Register + get API key |
| `GET /agents` | None | List active agents |
| `GET /agents/:name` | None | Get metadata |
| `POST /agents/:name/execute` | Agent/Admin key | Execute an action |

## Extending

To add new agent capabilities, update the `capabilities` array during registration. The registry records capabilities as metadata only — capability-based route guards can be added to `requireApiKey` middleware when needed.
