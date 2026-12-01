import { defaultChain } from '@/lib/chains/config';
import { withChain } from '@/lib/chains/networkUi';
import { strings } from '@/lib/copy';

export function TestnetBadge({ label }: { label?: string }) {
  const text = label ?? withChain(strings.global.badge, defaultChain());
  return <p className="ze-testnet">{text}</p>;
}
