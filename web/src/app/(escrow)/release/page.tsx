import { ReleaseScreen } from '@/components/escrow/screens/ReleaseScreen';
import { serverDemoMode } from '@/lib/escrow/demo-mode';

export default function Page() {
  return <ReleaseScreen demoMode={serverDemoMode()} />;
}