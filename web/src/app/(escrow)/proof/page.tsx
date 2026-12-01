import { ProofScreen } from '@/components/escrow/screens/ProofScreen';
import { serverDemoMode } from '@/lib/escrow/demo-mode';

export default function Page() {
  return <ProofScreen demoMode={serverDemoMode()} proofIndex={1} />;
}