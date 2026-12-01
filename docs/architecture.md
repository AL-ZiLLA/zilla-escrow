# Zilla Escrow architecture

This is a longer form of the diagram in the root README. It describes the
code as shipped on Arc Testnet and Arbitrum Sepolia. It does not describe
products that are not in this repository.

## Roles

An agreement has four named parties, stored on the contract
(`contracts/src/ZillaEscrow.sol`):

- **Client** creates or funds the agreement, approves change orders, releases
  funded milestones after proof, and may open a dispute or claim a timeout
  refund.
- **Provider** accepts the agreement, may propose change orders, and may
  submit proof.
- **Delivery agent** may submit proof (`submitProof` allows `msg.sender` to
  be the agent or the provider).
- **Arbiter** is a named address that can split a disputed milestone with
  `resolveDispute`. If the arbiter is silent for `ARBITER_TIMEOUT` (30 days),
  either the client or the provider can call `resolveDisputeAfterTimeout`.

There is no owner, pause, or upgrade path.

## Contract and token

`ZillaEscrow` holds official test USDC only through the ERC-20 interface.
Fee-on-transfer tokens are rejected so the escrowed amount always equals the
token balance of the contract. Addresses and decimals are configured per
chain in `web/src/lib/chains/config.ts` (do not hard-code a second copy).

On both shipped testnets the payment token is official test USDC with 6
decimals at the ERC-20 interface:

- Arc Testnet: `0x3600000000000000000000000000000000000000`
  ([Arc contract addresses](https://docs.arc.io/arc/references/contract-addresses.md))
- Arbitrum Sepolia: `0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d`
  ([Circle USDC](https://developers.circle.com/stablecoins/usdc-contract-addresses))

## Chain config

The web app reads a config-driven list of enabled chains. The first enabled
entry is the default (`defaultChain()` in `web/src/lib/chains/config.ts`).
Today that is Arc Testnet (chain id 5042002). Arbitrum Sepolia (421614) is
the second enabled entry and stays selectable. There is no mainnet entry
(ADR-ZE-4). Arc mainnet (5042) is not enabled.

Each chain record carries the escrow address, `deployBlock`, official USDC,
explorer URL, RPC env var plus public fallback, prepared agreement id, and
whether the v4 timeout path is enabled.

## Proof flow

1. The provider accepts the proposed agreement, freezing `baselineHash`.
2. The client calls `fundMilestone` for a milestone, transferring official
   test USDC into the contract.
3. The agent or provider calls `submitProof` with a proof hash and a URI.
4. The client calls `release`, which pays the provider.
5. Optional: change orders, `claimAfterReview`, `refundExpired`, or a
   dispute. A proof may still be posted while a milestone is disputed; the
   timeout split uses the snapshot taken when the dispute opened. See the
   timeout rule in the README, which matches `resolveDisputeAfterTimeout`.

The live demo is a password-gated Next.js app over these contracts. The
`/recorded` route replays an earlier Arbitrum Sepolia v3 run that used a mock
token, not official USDC.

## Companion demo caps (not escrow)

A separate in-contract budget guard (companion Solidity module under `contracts/src/`) holds
funds and lets a designated Circle SCA spender pay only allowlisted fictional
demo recipients within owner-set caps. It does not import or wrap `ZillaEscrow`,
does not participate in milestone fund or release, and is not live on Arc until
an operator deploys and a follow-up config PR sets `spendPolicy` in chain config.
