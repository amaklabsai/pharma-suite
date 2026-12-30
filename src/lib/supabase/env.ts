export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  return Boolean(url && key && url.startsWith('http'));
}

export function getEnvPackageTier(): 'starter' | 'growth' | 'pro' {
  const raw = (process.env.NEXT_PUBLIC_PACKAGE_TIER || 'pro').toLowerCase().trim();
  if (raw === 'starter' || raw === 'growth' || raw === 'pro') {
    return raw;
  }
  return 'pro';
}
