'use client';

import React, { useState } from 'react';
import { okToLeave } from '@/components/dashboard/sections';
import { useToast } from '@/components/ui';
import { browserClient } from '@/lib/supabase/browser';

export function SignOutButton({ className = 'btn btn-soft btn-sm shrink-0' }: { className?: string }) {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const signOut = async () => {
    if (!okToLeave()) return;
    setBusy(true);
    // Only this device: signing out on the counter computer must not sign the owner's phone out.
    const { error } = await browserClient().auth.signOut({ scope: 'local' });
    if (error) {
      setBusy(false);
      return toast('Not signed out. Check your connection and try again.');
    }
    // They already agreed to lose the changes, so the browser needn't ask again.
    document.querySelectorAll('[data-dirty]').forEach((form) => form.removeAttribute('data-dirty'));
    window.location.assign('/signin');
  };
  return (
    <button type="button" className={className} disabled={busy} aria-busy={busy} onClick={() => void signOut()}>
      Sign out
    </button>
  );
}
