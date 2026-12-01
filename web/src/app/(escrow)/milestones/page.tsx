import { MilestonesScreen } from '@/components/escrow/screens/MilestonesScreen';
import { serverDemoMode } from '@/lib/escrow/demo-mode';

export default function Page() {
  return <MilestonesScreen demoMode={serverDemoMode()} />;
}