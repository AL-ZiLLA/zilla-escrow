import { CreateScreen } from '@/components/escrow/screens/CreateScreen';
import { serverDemoMode } from '@/lib/escrow/demo-mode';

export default function Page() {
  return <CreateScreen demoMode={serverDemoMode()} initialAccept />;
}