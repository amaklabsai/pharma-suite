import { StoreShell } from '@/components/StoreShell';

export default async function StoreLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <StoreShell slug={slug}>{children}</StoreShell>;
}
