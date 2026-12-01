import { testnetBadge } from '@/lib/copy';

export function TestnetBadge({ label = testnetBadge }: { label?: string }) {
  return <p className="ze-testnet">{label}</p>;
}