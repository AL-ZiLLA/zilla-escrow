/** When more than one chain is enabled, the UI shows a list selector (AC-14). */
export function usesNetworkListMode(enabledChainCount: number) {
  return enabledChainCount > 1;
}

/** Fill {network} and {gasToken} in copy from the active chain config. */
export function withChain(
  template: string,
  chain: { name: string; nativeCurrency: { symbol: string } },
) {
  return template.replaceAll('{network}', chain.name).replaceAll('{gasToken}', chain.nativeCurrency.symbol);
}
