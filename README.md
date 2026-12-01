# Zilla Escrow

Milestone escrow for agent-run service work, by Zilla Labs ([@zillalabs_ai](https://x.com/zillalabs_ai)). The default demo network is Circle [Arc Testnet](https://docs.arc.io/arc/references/connect-to-arc); [Arbitrum Sepolia](https://docs.arbitrum.io/build-decentralized-apps/reference/contract-addresses) remains a selectable testnet.

A provider turns a signed scope into an on-chain agreement. The client funds each milestone in official test USDC, the delivery agent posts a proof pack, and the client releases with one click. Change orders add funds and move dates only when both sides agree, and every step leaves an audit trail.

> **Testnet only (ADR-ZE-4).** No mainnet, on any chain, and no real funds. Official test USDC has no value. Every name, amount and deliverable in the demo is fictional. The contract is not audited. Legal review of escrow and money transmission comes before any mainnet use.

The password-gated testnet demo is at [zilla-escrow-ivory.vercel.app](https://zilla-escrow-ivory.vercel.app).

## Deployments

Addresses and token identifiers are those in `web/src/lib/chains/config.ts`. Official test USDC is 6 decimals at the ERC-20 interface on both chains.

| Network | Version | Escrow | Official test USDC | Notes |
| --- | --- | --- | --- | --- |
| [Arc Testnet](https://explorer.testnet.arc.io) (5042002, default) | v4 | [`0x2d1C0fd2fB406369439702aCbac497FA7C894aD3`](https://explorer.testnet.arc.io/address/0x2d1C0fd2fB406369439702aCbac497FA7C894aD3) | [`0x3600000000000000000000000000000000000000`](https://explorer.testnet.arc.io/address/0x3600000000000000000000000000000000000000) | Deploy tx [`0x630b1e2c9732e509c9b9f5d62998ffcd0d8c838a095223f3c3888c8c8775f02c`](https://explorer.testnet.arc.io/tx/0x630b1e2c9732e509c9b9f5d62998ffcd0d8c838a095223f3c3888c8c8775f02c), deployBlock 75108574. [Blockscout-verified](https://explorer.testnet.arc.io/address/0x2d1C0fd2fB406369439702aCbac497FA7C894aD3). Prepared agreement 1 is Active. |
| [Arbitrum Sepolia](https://sepolia.arbiscan.io) (421614) | v4 | [`0xdA7e70C3D757B9156B0fead667C4bC6ce8873d79`](https://sepolia.arbiscan.io/address/0xdA7e70C3D757B9156B0fead667C4bC6ce8873d79) | [`0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d`](https://sepolia.arbiscan.io/token/0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d) | Deploy tx [`0x3cc5699176a304fbc36c649d210fdb2e03d9aa301cf0f428d9752a2cc710d3cd`](https://sepolia.arbiscan.io/tx/0x3cc5699176a304fbc36c649d210fdb2e03d9aa301cf0f428d9752a2cc710d3cd) ([Blockscout](https://arbitrum-sepolia.blockscout.com/tx/0x3cc5699176a304fbc36c649d210fdb2e03d9aa301cf0f428d9752a2cc710d3cd)), deployBlock 334254242. Sourcify `exact_match`. Contract also at [Blockscout](https://arbitrum-sepolia.blockscout.com/address/0xdA7e70C3D757B9156B0fead667C4bC6ce8873d79). Prepared agreement 1 is Active. |

Prior version (superseded, kept on `/recorded`): Arbitrum Sepolia v3 ZillaEscrow [`0x0f5d52bbabf08ee90dd349e11fcbc3cae6fb3eed`](https://sepolia.arbiscan.io/address/0x0f5d52bbabf08ee90dd349e11fcbc3cae6fb3eed#code) with a mock test token [`0x11aa41c1d312931852dad937718635f7949a4a82`](https://sepolia.arbiscan.io/address/0x11aa41c1d312931852dad937718635f7949a4a82#code) (not USDC), recorded 2026-10-28. Older recorded runs: v2 [`0xc2fec2d41a795d75286d8e52192a09cd1a3c8dd2`](https://sepolia.arbiscan.io/address/0xc2fec2d41a795d75286d8e52192a09cd1a3c8dd2#code), v1 [`0x9e851ebb3ebc62e22f3294da072ab966c3390421`](https://sepolia.arbiscan.io/address/0x9e851ebb3ebc62e22f3294da072ab966c3390421).

## Timeout rule

If a dispute is opened and the arbiter does not rule within 30 days, either party may settle on this default split: **50/50 if proof existed when the dispute opened; otherwise 100% to the client once the milestone is 7 days past due; proof posted during a dispute changes nothing.**

## Architecture

```mermaid
flowchart TB
  subgraph roles [Roles]
    Client
    Provider
    Agent[Delivery agent]
    Arbiter
  end
  subgraph chains [Chain config]
    Arc[Arc Testnet - default]
    Sepolia[Arbitrum Sepolia - selectable]
  end
  Contract[ZillaEscrow v4]
  USDC[Official test USDC]
  Client -->|create / fund / release| Contract
  Provider -->|accept / change orders| Contract
  Agent -->|submitProof| Contract
  Arbiter -->|resolveDispute| Contract
  Contract -->|holds and pays| USDC
  Arc --> Contract
  Sepolia --> Contract
```

Roles, the contract, official test USDC, the two-chain config, and the proof flow are explained at more length in [`docs/architecture.md`](docs/architecture.md). Arc-specific decimals, fees, verification, and faucet limits are in [`docs/building-on-arc.md`](docs/building-on-arc.md).

## What is in here

| Path | What it is |
| --- | --- |
| `contracts/` | Foundry project: `ZillaEscrow.sol` (v4), companion in-contract demo caps for a fictional evidence recipient (operator deploy pending — not escrow release), unit, fuzz, invariant and reentrancy tests, and deploy / prepare scripts. A mock stablecoin exists for local tests only and is not used as USDC. |
| `web/` | Password-gated Next.js testnet demo: create from scope, fund, proof, one-click release, change order, audit trail, on Arc Testnet or Arbitrum Sepolia. |
| `design-handoff/` | Brief, synthetic sample data, contract model and official brand assets. Start with `design-handoff/README.md`. |
| `docs/` | Architecture, Arc notes, scorecard and screenshots. |

## How the contract works

- **Agreement.** `createAgreement` stores the client, provider, delivery agent, token, milestones and a `scopeHash`. `acceptAgreement` confirms that hash and the delivery agent, and freezes the hash as `baselineHash`.
- **Milestones.** `fundMilestone` pulls the milestone payment into escrow. The agent or provider calls `submitProof` with a proof hash and URI. The client calls `release`.
- **Change orders.** `proposeChangeOrder` prices a change against the current scope version. `approveChangeOrder` applies it and bumps the version. Stale change orders cannot be approved.
- **Safety valves.** `claimAfterReview` pays the provider if the client goes silent after proof. `refundExpired` returns a funded milestone after its due date if no proof arrived. `openDispute` freezes a milestone and a named arbiter splits it with `resolveDispute`. Proof can still be posted while a milestone is disputed; see the timeout rule above. The contract checks only that a proof hash exists, not its quality, so name an active arbiter.
- **No admin.** No owner, pause or upgrade path. State-changing calls are non-reentrant, and fee-on-transfer tokens are rejected so held funds always equal the token balance.

## Run it

Requirements: [Foundry](https://book.getfoundry.sh/) (use [Arc Foundry](https://docs.arc.io/arc/references/connect-to-arc) for Arc Testnet deploy and verify), Node 22, pnpm.

```bash
git clone --recurse-submodules https://github.com/AL-ZiLLA/zilla-escrow
cd zilla-escrow/contracts
forge test                 # unit, fuzz and invariant suites

cd ../web
pnpm install
pnpm dev                   # http://localhost:3000
```

Variable names for local RPCs and the optional demo gate are in `.env.example` and `web/.env.example` (names only). Deploy and prepare scripts on Arc Testnet use a Foundry keystore via `--account` and `--password-file` (paths only; never commit keys or passwords). The older `Deploy.s.sol` path reads `DEPLOYER_PK` from an env file kept outside the repo.

`web/scripts/run-demo.ts` can still replay a local or Sepolia recorded flow into `web/src/data/run.json` for `/recorded`. That recorded walkthrough is the earlier Sepolia / mock-token run, not the live official-USDC demo.

## Tests

`forge test` on this branch (see the pull request for the exact summary line from the builder run):

```
Ran 9 test suites in 2.73s (3.07s CPU time): 72 tests passed, 0 failed, 0 skipped (72 total tests)
```

Web checks: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm check:network` (T23), and `pnpm build` in `web/`.

## License

The repository is under [Business Source License 1.1](LICENSE), converting to [Apache License, Version 2.0](https://www.apache.org/licenses/LICENSE-2.0) four years after each version is first published. Commercial and production use are reserved to the licensor, Unicorn Development Group LLC (Zilla Labs), except for the Additional Use Grant in `LICENSE` (non-production use, including evaluation, grant-program review, and test-network use with no real funds). See [`NOTICE`](NOTICE).

The on-chain ZillaEscrow v4 contracts were published with an MIT SPDX header at deployment; that header in `contracts/src/ZillaEscrow.sol` is left unchanged so verification still matches the deployed bytecode. The app and new first-party code, including new contracts, scripts and tests, are BSL 1.1. Third-party code (OpenZeppelin, forge-std) keeps its own licenses. The Zilla name and logo are not licensed for reuse.

## Testnet only

ADR-ZE-4: no mainnet, including Arc mainnet (5042), and no real funds, on any chain. This software is not audited and is a testnet demo.
