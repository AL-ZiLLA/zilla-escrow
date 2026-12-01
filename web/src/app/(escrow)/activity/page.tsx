import { ActivityScreen } from '@/components/escrow/screens/ActivityScreen';
import { serverDemoMode } from '@/lib/escrow/demo-mode';

export default function Page() {
  return <ActivityScreen demoMode={serverDemoMode()} />;
}