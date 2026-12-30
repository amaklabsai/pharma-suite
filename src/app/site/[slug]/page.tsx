import type { Metadata } from 'next';
import { Landing } from '@/components/public/Landing';

export const metadata: Metadata = { title: 'Medicine stock, licence and pharmacist' };

export default function Page() {
  return <Landing />;
}
