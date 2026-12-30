import type { Metadata } from 'next';
import { StartForm } from '@/components/StartForm';

export const metadata: Metadata = { title: 'Set up your pharmacy' };

export default function StartPage() {
  return <StartForm />;
}
