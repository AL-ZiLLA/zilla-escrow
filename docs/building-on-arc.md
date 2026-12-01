# Building on Arc Testnet (seed notes)

Facts below are from official Arc and Circle documentation and from the live
Arc Testnet deployment recorded in this repository. This is a seed, not a
full guide.

## USDC decimals: 6 vs 18

On Arc Testnet the official USDC contract is
`0x3600000000000000000000000000000000000000`
([Arc contract addresses](https://docs.arc.io/arc/references/contract-addresses.md)).

The ERC-20 interface of that token uses **6 decimals** for transfer, approve,
and `balanceOf`. Native gas on Arc is the same USDC, exposed as an 18-decimal
balance (a 10^12 factor). Official guidance: do not mix the two in arithmetic,
and do not treat `msg.value` as an escrow amount
([Arc EVM differences](https://docs.arc.io/arc/references/evm-differences.md),
[Connect to Arc](https://docs.arc.io/arc/references/connect-to-arc)).

ZillaEscrow v4 always moves escrowed funds through the 6-decimal IERC20
interface. Gas is paid separately in native USDC.

## Fee floor

Arc Testnet uses EIP-1559 and currently requires a minimum `maxFeePerGas` of
20 Gwei ([Connect to Arc](https://docs.arc.io/arc/references/connect-to-arc),
[EVM differences](https://docs.arc.io/arc/references/evm-differences.md)).
Deploys in this repo were broadcast with a higher cap (`40 gwei` plus a
`1 gwei` priority fee) after a live `eth_gasPrice` check.

Official docs ask teams to use Arc Foundry for deploy and verify on Arc
([Connect to Arc](https://docs.arc.io/arc/references/connect-to-arc)).

## Verification

The official block explorer is
[explorer.testnet.arc.io](https://explorer.testnet.arc.io)
([Connect to Arc](https://docs.arc.io/arc/references/connect-to-arc)).
The faucet-linked host `https://testnet.arcscan.app` 301-redirects to that
same explorer. v4 is Blockscout-verified at
[0x2d1C0fd2fB406369439702aCbac497FA7C894aD3](https://explorer.testnet.arc.io/address/0x2d1C0fd2fB406369439702aCbac497FA7C894aD3).

`contracts/src/ZillaEscrow.sol` keeps its original MIT SPDX header so the
source continues to match the deployed bytecode for that verification.

## Faucet limits

The public Circle faucet is [faucet.circle.com](https://faucet.circle.com/).
Circle's docs state that a testnet faucet drip is 20 USDC
([Fund an agent wallet](https://developers.circle.com/agent-stack/agent-wallets/wallet-operations/fund);
the public form is the faucet above, not a Circle Wallets requirement).
The public form uses reCAPTCHA; automated claim scripts are not a substitute
for a successful drip.
