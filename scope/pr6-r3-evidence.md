# PR #6 Round 3 (Knox R1–R6) — self-verify evidence

Paste-ready for PR comment. SHA recorded after push.

## R1 — regression (`check:network`)

- Removed `docs/pr6-body.md` (`git rm`); PR description lives on GitHub only.
- `pnpm check:network` → **T23 Arc-present-and-correct scan passed.**

## R2 — M2 agent binding (AgentSet, not fixture JSON)

- `fetchAgentSetFromChain` returns latest `{ agent, identityId }` from AgentSet events.
- `useAgentSetBinding` wires Agreement + Proof screens; fixture only when `NEXT_PUBLIC_TRUST_CHIPS_FIXTURE=1`.
- Removed `useFixtureAgentAddress.ts` / standalone `useAgentIdentityId.ts` (deprecated export kept on hook).
- Added `web/tests/agent-identity-binding.test.ts` (mocked `getContractEvents`).

## R3 — M7 Proof chips visible

- `AgentTrustChips` rendered in `ProofScreen` above `ProofPanel` (outside ProofPanel early return).
- Recaptured `docs/screenshots/pr3-bce-chips/proof-{dark,light}-{390,1440}.png` (fixture build; 2 chips visible each).

## R4 — M3 Arc mainnet (5042) negation carve-out

- `lineAllowsArcMainnet5042` requires negation on the same line as `Arc mainnet (5042)`.
- README positive line test + `docs/architecture.md` negation wording fixed.

## R5 — M6 agent card

- Dropped fabricated `registrations` / `agentId: 0` from `agent-card/zilla-delivery-agent.json`.

## R6 — M1 secret-shape scan

- `CIRCLE_ENTITY_SECRET` matches optional `export`, spaces, quoted/unquoted hex (16+ hex chars).
- Tests for export + quoted forms; tracked-file scan stays green.

## Lint / build / tests

| Check | Result |
|--------|--------|
| `pnpm test` (web) | **62/62** |
| `pnpm check:network` | **pass** |
| `pnpm lint` | pass (pre-existing warnings: `CreateScreen` ScopeRows, `StatesScreen` money) |
| `pnpm typecheck` | pass |
| `pnpm build` (no Circle env) | pass |
| `git diff main -- contracts` | **empty** |
| `forge test` | **72/72** |

## Commit

- Branch: `spec/circle-wallets-gas-erc8004`
- SHA: _(filled after push)_