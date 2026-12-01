import { notFound } from 'next/navigation';
import { StatesScreen } from '@/components/escrow/screens/StatesScreen';
import { serverDemoMode } from '@/lib/escrow/demo-mode';

export default function Page() {
  if (!serverDemoMode()) notFound();
  return <StatesScreen demoMode={true} />;
}