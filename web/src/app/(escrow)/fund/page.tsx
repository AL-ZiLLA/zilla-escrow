import { FundScreen } from '@/components/escrow/screens/FundScreen';
import { serverDemoMode } from '@/lib/escrow/demo-mode';

export default function Page() {
  return <FundScreen demoMode={serverDemoMode()} />;
}