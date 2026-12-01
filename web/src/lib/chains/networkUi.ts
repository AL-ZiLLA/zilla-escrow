/** When more than one chain is enabled, the UI shows a list selector (AC-14). */
export function usesNetworkListMode(enabledChainCount: number) {
  return enabledChainCount > 1;
}