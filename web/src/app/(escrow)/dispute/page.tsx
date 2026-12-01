import { DisputeScreen } from '@/components/escrow/screens/DisputeScreen';
import { serverDemoMode } from '@/lib/escrow/demo-mode';

export default function Page() {
  return <DisputeScreen demoMode={serverDemoMode()} />;
}