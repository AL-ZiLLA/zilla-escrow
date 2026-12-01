'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  createPublicClient,
  createWalletClient,
  custom,
  formatUnits,
  http,
  type Address,
  type Hex,
  type WalletClient,
} from 'viem';
import { arbitrumSepolia } from 'viem/chains';
import { chainRpcUrl, enabledChains, getChain, isEnabledChain } from '@/lib/chains/config';
import type { ChainConfig } from '@/lib/chains/types';
import { detectRoles, type Role } from '@/lib/escrow/design-model';
import { partyAddresses } from '@/lib/escrow/fixture-ui';

type EIP1193Provider = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: (event: string, handler: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, handler: (...args: unknown[]) => void) => void;
};

type WalletContextValue = {
  address: Address | null;
  chainId: number | null;
  appChain: ChainConfig;
  selectedChainId: number | null;
  setSelectedChainId: (id: number) => void;
  roles: Role[];
  connecting: boolean;
  usdcBalance: string | null;
  ethBalance: string | null;
  connect: () => Promise<void>;
  disconnect: () => void;
  switchToAppChain: (targetChainId?: number) => Promise<void>;
  refreshBalances: () => Promise<void>;
  walletClient: WalletClient | null;
  publicClient: ReturnType<typeof createPublicClient> | null;
  writesAllowed: boolean;
};

const WalletContext = createContext<WalletContextValue | null>(null);

function getProvider(): EIP1193Provider | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as Window & { ethereum?: EIP1193Provider }).ethereum;
}

function chainToViem(chain: ChainConfig) {
  if (chain.chainId === arbitrumSepolia.id) return arbitrumSepolia;
  return {
    id: chain.chainId,
    name: chain.name,
    nativeCurrency: chain.nativeCurrency,
    rpcUrls: { default: { http: [chain.publicRpcFallback] } },
  };
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [address, setAddress] = useState<Address | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [usdcBalance, setUsdcBalance] = useState<string | null>(null);
  const [ethBalance, setEthBalance] = useState<string | null>(null);
  const [walletClient, setWalletClient] = useState<WalletClient | null>(null);
  const [selectedChainId, setSelectedChainId] = useState<number | null>(null);

  const enabled = useMemo(() => enabledChains(), []);
  const appChain = useMemo(() => {
    const id = selectedChainId ?? enabled[0]?.chainId;
    return (id ? getChain(id) : enabled[0]) ?? enabled[0]!;
  }, [enabled, selectedChainId]);

  const rpcUrl = chainRpcUrl(appChain);
  const viemChain = useMemo(() => chainToViem(appChain), [appChain]);
  const publicClient = useMemo(
    () => createPublicClient({ chain: viemChain, transport: http(rpcUrl) }),
    [rpcUrl, viemChain],
  );

  const parties = useMemo(() => partyAddresses(), []);
  const roles = useMemo(
    () =>
      detectRoles(address as Hex | null, {
        client: parties.client ?? null,
        provider: parties.provider ?? null,
        agent: parties.agent ?? null,
        arbiter: parties.arbiter ?? null,
      }),
    [address, parties],
  );

  const writesAllowed = chainId !== null && isEnabledChain(chainId) && chainId === appChain.chainId;

  const syncWalletClient = useCallback(
    (provider: EIP1193Provider) => {
      setWalletClient(
        createWalletClient({
          chain: viemChain,
          transport: custom(provider),
        }),
      );
    },
    [viemChain],
  );

  const refreshBalances = useCallback(async () => {
    if (!address || !publicClient) {
      setUsdcBalance(null);
      setEthBalance(null);
      return;
    }
    try {
      const [eth, usdcRaw] = await Promise.all([
        publicClient.getBalance({ address }),
        publicClient.readContract({
          address: appChain.usdc.address,
          abi: [
            {
              name: 'balanceOf',
              type: 'function',
              stateMutability: 'view',
              inputs: [{ name: 'account', type: 'address' }],
              outputs: [{ name: '', type: 'uint256' }],
            },
          ] as const,
          functionName: 'balanceOf',
          args: [address],
        }),
      ]);
      setEthBalance(formatUnits(eth, appChain.nativeCurrency.decimals));
      setUsdcBalance(formatUnits(usdcRaw as bigint, appChain.usdc.decimals));
    } catch {
      setUsdcBalance(null);
      setEthBalance(null);
    }
  }, [address, appChain, publicClient]);

  const readChainId = useCallback(async (provider: EIP1193Provider) => {
    const hex = (await provider.request({ method: 'eth_chainId' })) as string;
    setChainId(Number.parseInt(hex, 16));
  }, []);

  const connect = useCallback(async () => {
    const provider = getProvider();
    if (!provider) throw new Error('No injected wallet');
    setConnecting(true);
    try {
      const accounts = (await provider.request({ method: 'eth_requestAccounts' })) as Address[];
      const next = accounts[0] ?? null;
      setAddress(next);
      syncWalletClient(provider);
      await readChainId(provider);
      if (next) await refreshBalances();
    } finally {
      setConnecting(false);
    }
  }, [readChainId, refreshBalances, syncWalletClient]);

  const disconnect = useCallback(() => {
    setAddress(null);
    setChainId(null);
    setWalletClient(null);
    setUsdcBalance(null);
    setEthBalance(null);
  }, []);

  const switchToAppChain = useCallback(async (targetChainId?: number) => {
    const provider = getProvider();
    if (!provider) throw new Error('No injected wallet');
    const target = (targetChainId != null ? getChain(targetChainId) : appChain) ?? appChain;
    const hexId = `0x${target.chainId.toString(16)}`;
    const targetRpc = chainRpcUrl(target);
    try {
      await provider.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: hexId }],
      });
    } catch (err) {
      const code = (err as { code?: number }).code;
      if (code === 4902) {
        await provider.request({
          method: 'wallet_addEthereumChain',
          params: [
            {
              chainId: hexId,
              chainName: target.name,
              rpcUrls: [targetRpc],
              nativeCurrency: target.nativeCurrency,
              blockExplorerUrls: [target.explorer],
            },
          ],
        });
      } else {
        throw err;
      }
    }
    await readChainId(provider);
  }, [appChain, readChainId]);

  useEffect(() => {
    const provider = getProvider();
    if (!provider?.on) return;
    const onAccounts = (accounts: unknown) => {
      const list = accounts as string[];
      const next = (list[0] as Address) ?? null;
      setAddress(next);
      if (next) void refreshBalances();
      else disconnect();
    };
    const onChain = () => void readChainId(provider);
    provider.on('accountsChanged', onAccounts);
    provider.on('chainChanged', onChain);
    return () => {
      provider.removeListener?.('accountsChanged', onAccounts);
      provider.removeListener?.('chainChanged', onChain);
    };
  }, [disconnect, readChainId, refreshBalances]);

  const value: WalletContextValue = {
    address,
    chainId,
    appChain,
    selectedChainId,
    setSelectedChainId,
    roles,
    connecting,
    usdcBalance,
    ethBalance,
    connect,
    disconnect,
    switchToAppChain,
    refreshBalances,
    walletClient,
    publicClient: publicClient as WalletContextValue['publicClient'],
    writesAllowed,
  };

  return <WalletContext value={value}>{children}</WalletContext>;
}

export function useWallet() {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error('WalletProvider is required');
  return ctx;
}