import { ChangesScreen } from '@/components/escrow/screens/ChangesScreen';
import { serverDemoMode } from '@/lib/escrow/demo-mode';

export default function Page() {
  return <ChangesScreen demoMode={serverDemoMode()} />;
}