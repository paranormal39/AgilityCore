# VoteChain & Laylaa — Handover Document

## Status

**All milestones complete (M1–M7).** MVP endpoints for VoteChain and Laylaa are live and tested.

## Milestones

- [x] **M1 — DB layer**: `src/db/appData.service.ts` + 7 tables + constraints, wired into `bootstrap()`.
- [x] **M2 — VoteChain routes**: feed/explore/trending/following, DAO discovery + follow/unfollow, proposal detail + comment, admin create endpoints.
- [x] **M3 — Voting**: yes/no/abstain with tallies + double-vote guard; `/vote/private` with proof/simulation fallback.
- [x] **M4 — Laylaa routes**: list, buy, NFT details, private-offer (seller-only), offer/accept.
- [x] **M5 — Swagger**: full paths + component schemas + examples + error responses.
- [x] **M6 — Tests**: votechain + marketplace supertest suites pass.
- [x] **M7 — Verify**: `typecheck` + `test` green, `/docs` renders all endpoints.

## Session log

### 2026-06-09 — Session 1

- Created `src/db/appData.service.ts` with 7 tables + WAL mode + typed query helpers.
- Rewrote `src/api/routes/apps/votechain.route.ts` — 20 endpoints covering feed, DAO discovery, proposals, comments, and voting (including private Midnight proof).
- Rewrote `src/api/routes/apps/marketplace.route.ts` — 6 endpoints covering NFT listings, purchases, private offers, and offer acceptance.
- Updated `src/api/swagger.ts` with full OpenAPI coverage: new component schemas (Dao, Proposal, Comment, VoteResult, NftListing, NftOffer) + all endpoint paths with request/response schemas + error codes.
- Created `src/tests/votechain.test.ts` (23 tests) and `src/tests/marketplace.test.ts` (13 tests).
- Fixed vitest config for `better-sqlite3` compatibility (`pool: 'forks'`, `singleFork: true`).
- Fixed pre-existing health.test.ts hardcoded admin key bug.
- Fixed route ordering: `/nft/offers` before `/nft/:id` to avoid param collision.
- **Result**: `tsc --noEmit` passes, `vitest run` = 45/45 tests green.

## Pending / next steps

- Wire real chain adapters for vote submission (currently simulated `txHash`).
- Connect Midnight proof server for real private votes (falls back to simulation).
- Add pagination to feed/listing endpoints for production scale.
- Frontend integration can begin immediately against these stable contracts.
- Consider adding `GET /api/v1/marketplace/nft/listings` for browsing all active listings.

## Known issues / open questions

- All `txHash` values are simulated (`meta.simulation: true`) until real chain adapters are configured.
- No seed data — endpoints return `[]` until DAOs/proposals are created via admin endpoints.
- Private vote proof type uses `'governance'` (valid ProofRequest type) since `'private-vote'` isn't in the type union.

## How to run

```bash
npm run dev          # start dev server (hot reload)
npm run test         # run test suite (45 tests)
npm run typecheck    # TypeScript type check
```

- Swagger UI: http://localhost:3000/docs
- OpenAPI JSON: http://localhost:3000/openapi.json
- Health: http://localhost:3000/health

## Files changed

| File | Action |
|------|--------|
| `src/db/appData.service.ts` | Created — DB service with 7 tables |
| `src/api/routes/apps/votechain.route.ts` | Rewritten — full VoteChain endpoints |
| `src/api/routes/apps/marketplace.route.ts` | Rewritten — full Laylaa endpoints |
| `src/api/swagger.ts` | Updated — new schemas + endpoint paths |
| `src/index.ts` | Updated — wire `appData.init()` |
| `src/tests/votechain.test.ts` | Created — 23 tests |
| `src/tests/marketplace.test.ts` | Created — 13 tests |
| `src/tests/health.test.ts` | Fixed — dynamic admin key |
| `vitest.config.ts` | Updated — `singleFork` for native modules |
| `HANDOVER.md` | Created — this file |
