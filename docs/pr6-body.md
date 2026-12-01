# PR #6 — Parts B + C1 + E (r2, Knox M1–M8)

**Branch:** `spec/circle-wallets-gas-erc8004`  
**Head commit:** `94ccb1a` (full: `94ccb1ad4f66ac389650296601fc870ed87dc502` on branch `spec/circle-wallets-gas-erc8004`).

## Not live until operator steps

**Circle Wallets, Gas Station sponsorship, and ERC-8004 identity are not live** in the demo or README claims until Al completes the operator queue: Console `TEST_API_KEY:`, billing gate, SCA wallet create, ERC-8004 registration, bind + proof on Arc Testnet, and the follow-up config PR setting `agentProfile` (and `gasStationVerified` only if billing allows). Shipped Arc chain config has registry addresses and scripts only; `agentProfile` is absent on purpose.

## Per-function / artifact sources

| Artifact | Source |
|----------|--------|
| `createWallets` `accountType: SCA`, `blockchains: ['ARC-TESTNET']` | [Circle Gas Station / SCA](https://developers.circle.com/wallets/gas-station/send-a-gasless-transaction) |
| `initiateDeveloperControlledWalletsClient`, `createContractExecutionTransaction` | [Circle dev-controlled wallets](https://developers.circle.com/wallets/dev-controlled/create-your-first-wallet) |
| `TEST_API_KEY:` credential guard | [Circle API keys](https://developers.circle.com/api-reference/keys) |
| IdentityRegistry `0x8004A818…`, Reputation `0x8004B663…`, Validation `0x8004Cb1BF…` | [Arc contract addresses](https://docs.arc.io/arc/references/contract-addresses.md) |
| `register(string)` + `ownerOf` | [Arc ERC-8004 tutorial](https://docs.arc.io/arc/tutorials/register-your-first-ai-agent.md), [EIP-8004 registration file § Agent registration](https://eips.ethereum.org/EIPS/eip-8004#agent-registration) |
| `submitProof`, `setAgent` calldata | `contracts/src/ZillaEscrow.sol` ABI (unchanged v4) |
| Agent card `services[].name` + `services[].endpoint` | [EIP-8004 registration-v1 structure](https://eips.ethereum.org/EIPS/eip-8004#agent-registration) |

## M1–M8 (r2)

- **M1** — `web/scripts/lib/secret-shape-scan.mjs` scans **`git ls-files`** line-by-line; empty `.env.example` assignments allowed; unit test proves `DEPLOYER_PK=0x…` fails.
- **M2** — `useAgentIdentityId()` merges `agentProfile.erc8004AgentId` with on-chain `AgentSet`; screens no longer hard-code `0n`.
- **M3** — `check-forbidden-network.mjs` scans repo-root `README.md` + `docs/`; README/ADR `Arc mainnet (5042)` carve-out; self-test rejects README `Circle Wallet` claim without config.
- **M4** — `agent-chips-registry.test.ts` + expanded claims-policy tests (Bridge Kit, Gateway, Paymaster).
- **M5** — `buildCreateAgentWalletDryRunBody()` unit-tested (`SCA`, `ARC-TESTNET`).
- **M6** — `agent-card/zilla-delivery-agent.json` updated to EIP-8004 registration shape.
- **M7** — Screenshots with `NEXT_PUBLIC_TRUST_CHIPS_FIXTURE=1` (labeled banner, not live) in `docs/screenshots/pr3-bce-chips/`; header `.esc-network` wrap fixes 390px overflow (0px on capture).
- **M8** — This file is the PR body for Al to paste; gh create/update is not available from the agent account.

## §4 checklist evidence (commit `94ccb1a`)

```
$ cd web && pnpm test
# tests 54
# pass 54
# fail 0

$ pnpm check:network
T23 Arc-present-and-correct scan passed.

$ pnpm lint && pnpm typecheck
(clean)

$ pnpm build   # no Circle env
(success)

$ git diff main -- contracts
(empty)

$ forge test   # contracts/
Ran 9 test suites … 72 tests passed, 0 failed, 0 skipped (72 total tests)

$ pnpm agent:create-wallet --dry-run
(accountType SCA, blockchain ARC-TESTNET in JSON body)

$ pnpm agent:create-wallet   # no CIRCLE_*
Set CIRCLE_API_KEY, CIRCLE_ENTITY_SECRET … Values are never printed.

$ rg "@circle-fin" web/src
(no matches)
```

### Screenshots

- Without chips (default build): `docs/screenshots/pr3-bce/`
- **Fixture only** (`NEXT_PUBLIC_TRUST_CHIPS_FIXTURE=1`, banner visible): `docs/screenshots/pr3-bce-chips/`

## Operator steps still pending

1. Circle Console + vault env names (`CIRCLE_*`, `TEST_API_KEY:` only).
2. Gas Station billing gate on testnet Console before trusting sponsorship.
3. `pnpm agent:create-wallet` → fund faucet → `agent:register` → provider `bind-identity` → `agent-submit-proof`.
4. Config PR: real `agentProfile` on Arc (remove reliance on screenshot fixture env).

## ReputationRegistry

Skipped in this PR (optional stretch per spec).