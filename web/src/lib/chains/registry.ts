import type { ChainConfig } from './types';

export function createChainRegistry(chains: readonly ChainConfig[]) {
  const byId = new Map(chains.map((c) => [c.chainId, c]));

  return {
    enabledChains(): ChainConfig[] {
      return chains.filter((c) => c.enabled);
    },
    getChain(chainId: number): ChainConfig | undefined {
      return byId.get(chainId);
    },
    defaultChain(): ChainConfig {
      const enabled = chains.filter((c) => c.enabled);
      if (enabled.length !== 1) throw new Error('Expected exactly one enabled chain in shipped config');
      return enabled[0]!;
    },
    explorerTx(chainId: number, hash: string): string {
      const chain = byId.get(chainId);
      if (!chain) throw new Error('Unknown chain');
      return `${chain.explorer}/tx/${hash}`;
    },
    explorerAddress(chainId: number, addr: string): string {
      const chain = byId.get(chainId);
      if (!chain) throw new Error('Unknown chain');
      return `${chain.explorer}/address/${addr}`;
    },
    chainRpcUrl(chain: ChainConfig): string {
      if (typeof process !== 'undefined' && process.env[chain.rpcEnvVar]) {
        return process.env[chain.rpcEnvVar]!;
      }
      return chain.publicRpcFallback;
    },
    isWriteChain(chainId: number | null | undefined): boolean {
      if (chainId == null) return false;
      const chain = byId.get(chainId);
      return Boolean(chain?.enabled);
    },
  };
}