import type { Address } from 'viem';
import type { ChainConfig } from './types';
import { createChainRegistry } from './registry';

/**
 * Shipped chain list. Two enabled testnets: Arc Testnet (default, first) and
 * Arbitrum Sepolia. No mainnet entry is present or allowed (ADR-ZE-4).
 *
 * Arc Testnet parameters come from official Circle / Arc docs and were live-checked
 * at implementation (cast chain-id 5042002, USDC decimals 6 at the ERC-20 interface).
 * Native gas is USDC at 18 decimals; escrow amounts use the 6-decimal IERC20
 * interface at the same address. Do not mix the two in arithmetic.
 *
 * testnet.arcscan.app 301-redirects to explorer.testnet.arc.io; the official explorer
 * URL is used here.
 */
const V3_SEPOLIA_ESCROW = '0x0f5d52bbabf08ee90dd349e11fcbc3cae6fb3eed' as Address;
const V4_SEPOLIA_ESCROW = '0xdA7e70C3D757B9156B0fead667C4bC6ce8873d79' as Address;
const SEPOLIA_MOCK_TOKEN = '0x11aa41c1d312931852dad937718635f7949a4a82' as Address;
const SEPOLIA_USDC = '0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d' as Address;
const ARC_TESTNET_USDC = '0x3600000000000000000000000000000000000000' as Address;
const V4_ARC_ESCROW = '0x2d1C0fd2fB406369439702aCbac497FA7C894aD3' as Address;

export const CHAINS: readonly ChainConfig[] = [
  {
    chainId: 5042002,
    name: 'Arc Testnet',
    rpcEnvVar: 'NEXT_PUBLIC_RPC_ARC_TESTNET',
    publicRpcFallback: 'https://rpc.testnet.arc.io',
    explorer: 'https://explorer.testnet.arc.io',
    nativeCurrency: { name: 'USDC', symbol: 'USDC', decimals: 18 },
    usdc: { address: ARC_TESTNET_USDC, decimals: 6, symbol: 'USDC' },
    escrow: { address: V4_ARC_ESCROW, version: 'v4', deployBlock: 75108574n },
    priorVersions: [],
    faucets: {
      usdc: 'https://faucet.circle.com/',
      eth: null,
    },
    // Agreement 3: unfunded, 3 milestones of 1 USDC, created by the operator run 2026-12-01 with the
    // Circle SCA as agent (create tx 0x675db10f…4400, block 75138716). Agreement 2 (create tx
    // 0x9c4d4f83…9324) stays Released on-chain as the finished-flow proof.
    preparedAgreementId: 3n,
    timeoutEnabled: true,
    enabled: true,
    // Identity registries on Arc Testnet — https://docs.arc.io/arc/references/contract-addresses.md
    erc8004: {
      identity: '0x8004A818BFB912233c491871b3d84c89A494BD9e',
      reputation: '0x8004B663056A597Dffe9eCcC1965A193B7388713',
      validation: '0x8004Cb1BF31DAf7788923b405b754f57acEB4272',
    },
    // Circle developer-controlled SCA wallet (ARC-TESTNET), created by the operator run 2026-12-01.
    // ERC-8004 identity 898346 registered from this wallet: tx 0x8dd2d9f3…f16d.
    // gasStationVerified: Circle Console read-only confirm 2026-12-01 2:35 PM MT (GroKy): Default Arc Testnet
    // Policy, Sponsored Transactions, Settled, 2 txs. Sponsored proof tx 0x96b801e1…357e.
    agentProfile: {
      address: '0xE74AAA72a56eb4B10e059579313D7a999Ac0f150',
      kind: 'circle-wallet',
      erc8004AgentId: 898346n,
      gasStationVerified: true,
    },
    // AgentSpendPolicy (C2), official Arc USDC, Blockscout-verified.
    // Deploy tx 0xa2120f4ceb1e3fc6cef4c75a261384b5b86f2f3b290da962b0e2f3f3ce49c2ed,
    // setLimits(1000000, 2000000, 86400) tx 0x15bd6608e4cfacc367a9a8f6fdac69cd569c58121ae092cdfbeb4698bdd7d758.
    spendPolicy: {
      address: '0x42650294cBcD5FE88B06198CebA89C7fC81a3FeE',
      explorer: 'https://explorer.testnet.arc.io/address/0x42650294cBcD5FE88B06198CebA89C7fC81a3FeE',
      perTxCap: 1000000n,
      periodCap: 2000000n,
      periodSeconds: 86400,
    },
  },
  {
    chainId: 421614,
    name: 'Arbitrum Sepolia',
    rpcEnvVar: 'NEXT_PUBLIC_RPC_ARBITRUM_SEPOLIA',
    publicRpcFallback: 'https://sepolia-rollup.arbitrum.io/rpc',
    explorer: 'https://sepolia.arbiscan.io',
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    usdc: { address: SEPOLIA_USDC, decimals: 6, symbol: 'USDC' },
    escrow: { address: V4_SEPOLIA_ESCROW, version: 'v4', deployBlock: 334254242n },
    priorVersions: [
      { escrow: V3_SEPOLIA_ESCROW, token: SEPOLIA_MOCK_TOKEN, label: 'v3 · mock token · Oct 28, 2026' },
    ],
    faucets: {
      usdc: 'https://faucet.circle.com/',
      eth: 'https://docs.arbitrum.io/chain-info',
    },
    preparedAgreementId: 1n,
    timeoutEnabled: true,
    enabled: true,
  },
] as const;

const registry = createChainRegistry(CHAINS);

export const enabledChains = () => registry.enabledChains();
export const getChain = (chainId: number) => registry.getChain(chainId);
export const defaultChain = () => registry.defaultChain();
export const isEnabledChain = (chainId: number) => registry.isEnabledChain(chainId);
export const explorerTx = (chainId: number, hash: string) => registry.explorerTx(chainId, hash);
export const explorerAddress = (chainId: number, addr: string) => registry.explorerAddress(chainId, addr);
export const chainRpcUrl = (chain: ChainConfig) => registry.chainRpcUrl(chain);
export { createChainRegistry };
