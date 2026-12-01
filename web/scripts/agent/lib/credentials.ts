/**
 * Circle credential names only — never log values.
 * @see https://developers.circle.com/api-reference/keys (TEST_API_KEY vs LIVE_API_KEY)
 */

const REQUIRED_LIVE = ['CIRCLE_API_KEY', 'CIRCLE_ENTITY_SECRET'] as const;
export type CircleEnv = {
  apiKey: string;
  entitySecret: string;
  walletSetId?: string;
  agentWalletId?: string;
};

export function missingCredentialMessage(): string {
  return `Set ${REQUIRED_LIVE.join(', ')} (and wallet ids when needed) in the environment. Values are never printed.`;
}

export function readCircleEnv(requireWalletIds: boolean): CircleEnv {
  const apiKey = process.env.CIRCLE_API_KEY;
  const entitySecret = process.env.CIRCLE_ENTITY_SECRET;
  if (!apiKey || !entitySecret) {
    throw new Error(missingCredentialMessage());
  }
  assertTestnetApiKey(apiKey);
  const walletSetId = process.env.CIRCLE_WALLET_SET_ID;
  const agentWalletId = process.env.CIRCLE_AGENT_WALLET_ID;
  if (requireWalletIds && (!walletSetId || !agentWalletId)) {
    throw new Error(
      `Set CIRCLE_WALLET_SET_ID and CIRCLE_AGENT_WALLET_ID in the environment. Values are never printed.`,
    );
  }
  return { apiKey, entitySecret, walletSetId, agentWalletId };
}

/** Circle Console testnet keys use the TEST_API_KEY prefix (not LIVE_API_KEY). */
export function assertTestnetApiKey(apiKey: string): void {
  if (!apiKey.startsWith('TEST_API_KEY:')) {
    throw new Error(
      'CIRCLE_API_KEY must be a Console testnet key (TEST_API_KEY: prefix). LIVE_API_KEY keys are refused.',
    );
  }
}