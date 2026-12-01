import { AgreementScreen } from '@/components/escrow/screens/AgreementScreen';
import { serverDemoMode } from '@/lib/escrow/demo-mode';

export default function Page() {
  return <AgreementScreen demoMode={serverDemoMode()} />;
}