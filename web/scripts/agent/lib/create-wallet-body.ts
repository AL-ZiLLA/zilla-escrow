import { ARC_TESTNET_CIRCLE_CODE } from './chain-guard';

export type CreateAgentWalletDryRunBody = {
  walletSet: { name: string };
  wallets: {
    walletSetId: string;
    blockchains: string[];
    count: number;
    accountType: 'SCA';
  };
};

/**
 * Dry-run request shape for createWalletSet + createWallets (Circle SCA on Arc Testnet).
 * @see https://developers.circle.com/wallets/gas-station/send-a-gasless-transaction
 */
export function buildCreateAgentWalletDryRunBody(
  agentLabel: string,
  blockchain = ARC_TESTNET_CIRCLE_CODE,
): CreateAgentWalletDryRunBody {
  return {
    walletSet: { name: `${agentLabel} wallet set` },
    wallets: {
      walletSetId: '<from createWalletSet>',
      blockchains: [blockchain],
      count: 1,
      accountType: 'SCA',
    },
  };
}