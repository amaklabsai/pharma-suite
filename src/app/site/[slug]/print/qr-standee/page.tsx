import type { Metadata } from 'next';
import { Standee } from '@/components/public/Standee';

export const metadata: Metadata = { title: 'Counter QR sign' };

export default function QrStandeePage() {
  return <Standee />;
}
