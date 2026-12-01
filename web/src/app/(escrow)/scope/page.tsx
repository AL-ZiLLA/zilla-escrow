import { ScopeScreen } from '@/components/escrow/screens/ScopeScreen';
import { serverDemoMode } from '@/lib/escrow/demo-mode';

export default function Page() {
  return <ScopeScreen demoMode={serverDemoMode()} />;
}