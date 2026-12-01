import { ConnectScreen } from '@/components/escrow/screens/ConnectScreen';
import { serverDemoMode } from '@/lib/escrow/demo-mode';

export default function Page() {
  return <ConnectScreen demoMode={serverDemoMode()} />;
}