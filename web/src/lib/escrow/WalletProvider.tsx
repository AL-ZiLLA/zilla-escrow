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
import { defaultChain, chainRpcUrl } from '@/lib/chains/config';
import { detectRoles, type Role } from '@/lib/escrow/design-model';
import { sample } from '@/lib/escrow/model';

type EIP1193Provider = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: (event: string, handler: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, handler: (...args: unknown[]) => void) => void;
};

type WalletContextValue = {
  address: Address | null;
  chainId: number | null;
  roles: Role[];
  connecting: boolean;
  usdcBalance: string | null;
  ethBalance: string | null;
  connect: () => Promise<void>;
  disconnect: () => void;
  switchToAppChain: () => Promise<void>;
  refreshBalances: () => Promise<void>;
  walletClient: WalletClient | null;
  publicClient: ReturnType<typeof createPublicClient> | null;
};

const WalletContext = createContext<WalletContextValue | null>(null);

const chainConfig = defaultChain();
const CHAIN_ID = chainConfig.chainId;
const viemChain = arbitrumSepolia;

function getProvider(): EIP1193Provider | undefined {
  if (typeof window === 'undefined') return undefined;
  const eth = (window as Window & { ethereum?: EIP1193Provider }).ethereum;
  return eth;
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [address, setAddress] = useState<Address | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [usdcBalance, setUsdcBalance] = useState<string | null>(null);
  const [ethBalance, setEthBalance] = useState<string | null>(null);
  const [walletClient, setWalletClient] = useState<WalletClient | null>(null);

  const rpcUrl = chainRpcUrl(chainConfig);
  const publicClient = useMemo(
    () =>
      createPublicClient({
        chain: viemChain,
        transport: http(rpcUrl),
      }),
    [rpcUrl],
  );

  const parties = useMemo(
    () => ({
      client: sample.escrow.agreement.client as Hex,
      provider: sample.escrow.agreement.provider as Hex,
      agent: sample.escrow.agreement.agent as Hex,
      arbiter: sample.escrow.agreement.arbiter as Hex,
    }),
    [],
  );

  const roles = useMemo(() => detectRoles(address as Hex | null, parties), [address, parties]);

  const syncWalletClient = useCallback((provider: EIP1193Provider) => {
    setWalletClient(
      createWalletClient({
        chain: viemChain,
        transport: custom(provider),
      }),
    );
  }, []);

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
          address: chainConfig.usdc.address,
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
      setEthBalance(formatUnits(eth, 18));
      setUsdcBalance(formatUnits(usdcRaw as bigint, chainConfig.usdc.decimals));
    } catch {
      setUsdcBalance(null);
      setEthBalance(null);
    }
  }, [address, publicClient]);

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

  const switchToAppChain = useCallback(async () => {
    const provider = getProvider();
    if (!provider) throw new Error('No injected wallet');
    const hexId = `0x${CHAIN_ID.toString(16)}`;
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
              chainName: chainConfig.name,
              rpcUrls: [rpcUrl],
              nativeCurrency: chainConfig.nativeCurrency,
              blockExplorerUrls: [chainConfig.explorer],
            },
          ],
        });
      } else {
        throw err;
      }
    }
    await readChainId(provider);
  }, [readChainId, rpcUrl]);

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
  };

  return <WalletContext value={value}>{children}</WalletContext>;
}

export function useWallet() {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error('WalletProvider is required');
  return ctx;
}

/** Stub for forthcoming contract writes — returns a typed wallet client when connected. */
export function useWalletWrite() {
  const { walletClient, address, chainId, switchToAppChain } = useWallet();
  return {
    ready: Boolean(walletClient && address && chainId === CHAIN_ID),
    walletClient,
    address,
    ensureChain: switchToAppChain,
  };
}