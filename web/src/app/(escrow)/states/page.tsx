import { redirect } from 'next/navigation';
import { isDemoMode } from '@/lib/escrow/model';
import { DemoScreen } from '@/components/escrow/DemoScreen';

export default function Page() {
  if (!isDemoMode()) redirect('/agreement');
  return <DemoScreen screen="states" />;
}