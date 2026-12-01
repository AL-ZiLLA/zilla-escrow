import { StatesScreen } from '@/components/escrow/screens/StatesScreen';
import { serverDemoMode } from '@/lib/escrow/demo-mode';

export default function Page() {
  return <StatesScreen demoMode={serverDemoMode()} />;
}