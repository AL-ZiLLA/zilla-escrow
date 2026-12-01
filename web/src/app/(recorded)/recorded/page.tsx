import { RecordedScreen } from '@/components/escrow/screens/RecordedScreen';
import { serverDemoMode } from '@/lib/escrow/demo-mode';
export default function Page() {
  return <RecordedScreen demoMode={serverDemoMode()} />;
}