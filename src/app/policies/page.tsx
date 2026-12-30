import type { Metadata } from 'next';
import { Policies } from '@/components/public/Policies';

export const metadata: Metadata = { title: 'Privacy, returns and complaints | Kashi Medicos' };

export default function PoliciesPage() {
  return <Policies />;
}
