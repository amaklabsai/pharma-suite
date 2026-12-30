'use client';

import React, { useState } from 'react';
import { useToast } from '@/components/ui';
import { browserClient } from '@/lib/supabase/browser';

export function SignOutButton() {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const signOut = async () => {
    setBusy(true);
    // Only this device: signing out on the counter computer must not sign the owner's phone out.
    const { error } = await browserClient().auth.signOut({ scope: 'local' });
    if (error) {
      setBusy(false);
      return toast('Not signed out. Check your connection and try again.');
    }
    window.location.assign('/signin');
  };
  return (
    <button type="button" className="btn btn-soft btn-sm shrink-0" disabled={busy} onClick={() => void signOut()}>
      Sign out
    </button>
  );
}
