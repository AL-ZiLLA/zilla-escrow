export const errors: Record<string, string> = {
  NotAuthorized: 'This wallet cannot take this action. Choose the correct agreement role.',
  NotParty: 'Only the client or provider can take this action.',
  WrongAgreementStatus: 'The agreement is no longer in the required state. Refresh it.',
  WrongMilestoneStatus: 'This milestone changed. Refresh before trying again.',
  WrongChangeOrderStatus: 'This change has already been answered or withdrawn. Refresh it.',
  HashMismatch: 'This scope does not match the proposal. Reload the exact proposed scope before accepting.',
  NotFullyFunded: 'Fund the remaining amount before submitting proof or releasing payment.',
  NothingToFund: 'This milestone is already fully funded. Refresh the agreement.',
  TooEarly: 'The review or refund window has not ended. Check the unlock time.',
  StaleChangeOrder: 'The agreement changed since this was proposed. Ask for a fresh change order.',
  NoOp: 'Add a cost or move the due date later before proposing this change.',
  InvalidDate: 'Choose a valid future date for a new milestone. Existing dates cannot move earlier.',
  InvalidAmount: 'Enter a positive amount within the contract limit.',
  TooManyMilestones: 'An agreement can contain up to 64 milestones.',
  AmountExceedsEscrow: 'The split must add up to the held amount. Lower the provider amount.',
  UnsupportedToken: 'This token does not transfer the exact amount required. Use the supported test token.',
  InvalidAddress: 'Check the client, provider, arbiter and token addresses.',
  InvalidRoles: 'Check the wallet roles. Client and arbiter must be separate from the other roles.',
  InvalidHash: 'The document fingerprint is missing or invalid. Rebuild the document hash.',
  UnknownMilestone: 'This milestone does not exist. Refresh the agreement.',
  UnknownChangeOrder: 'This change order does not exist. Refresh the agreement.',
  ReentrancyGuardReentrantCall: 'The contract blocked this request. Refresh and try once more.',
  SafeERC20FailedOperation: 'The token transfer failed. Check the token balance and allowance.',
  ERC20InsufficientAllowance: 'Allow the escrow contract to use the required USDC first.',
  ERC20InsufficientBalance: 'Your test token balance is too low. Get test USDC before funding.',
  UserRejected: 'You cancelled in your wallet. Nothing was sent.',
  WrongNetwork: 'Switch to the selected testnet to continue.',
  InsufficientToken: 'You need 1,800.00 USDC. Your wallet has 250.00 USDC.',
  InsufficientGas: 'You need the network fee token (test USDC on Arc Testnet, test ETH on Arbitrum Sepolia) to pay gas. Get the fee token and retry.',
  RPC: 'We could not reach the selected testnet. Check the transaction receipt before retrying a payment.',
};

export function mapWriteError(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err);
  if (/user rejected|user denied|ACTION_REJECTED|4001/i.test(message)) return errors.UserRejected;
  if (/insufficient funds for gas|insufficient funds/i.test(message)) return errors.InsufficientGas;
  if (/allowance|ERC20InsufficientAllowance/i.test(message)) return errors.ERC20InsufficientAllowance;
  if (/balance|ERC20InsufficientBalance|InsufficientToken/i.test(message)) return errors.ERC20InsufficientBalance;
  if (/fetch|network|timeout|ECONNREFUSED/i.test(message)) return errors.RPC;
  for (const [key, copy] of Object.entries(errors)) {
    if (message.includes(key)) return copy;
  }
  return message || 'Transaction failed. Refresh and try again.';
}
