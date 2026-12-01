import { LandingScreen } from '@/components/escrow/screens/LandingScreen';
import { serverDemoMode } from '@/lib/escrow/demo-mode';

export default function Page() {
  return <LandingScreen demoMode={serverDemoMode()} />;
}