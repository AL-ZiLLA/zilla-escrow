import { TimelineScreen } from '@/components/escrow/screens/TimelineScreen';
import { serverDemoMode } from '@/lib/escrow/demo-mode';

export default function Page() {
  return <TimelineScreen demoMode={serverDemoMode()} />;
}