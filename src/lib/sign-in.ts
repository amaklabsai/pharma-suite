import type { AuthError, PostgrestError } from '@supabase/supabase-js';

/** Where to go after signing in. Anything but our own pages is ignored, so a link can't send someone elsewhere. */
export const safeNext = (next: unknown) =>
  typeof next === 'string' && /^\/(pharmacies|admin)(\/[a-z0-9-]{1,50}){0,2}$/.test(next) ? next : '/pharmacies';

export const NO_CONNECTION = 'We couldn’t reach the server. Check your connection and try again.';

export function authMessage(error: AuthError): string {
  switch (error.code) {
    case 'otp_expired':
      return 'That code is wrong or has expired. Check it, or ask for a new one.';
    case 'over_email_send_rate_limit':
      return 'A code was asked for only a moment ago, or too many were. Wait a minute, then try again.';
    case 'over_request_rate_limit':
      return 'Too many tries. Wait a few minutes, then try again.';
    case 'email_address_invalid':
    case 'validation_failed':
      return 'Check the email address.';
    case 'email_address_not_authorized':
      return 'We can’t send email to this address yet. The email service still has to be set up.';
  }
  return error.name === 'AuthRetryableFetchError' ? NO_CONNECTION : 'Something went wrong on our side. Try again in a few minutes.';
}

/** The database writes its refusals in plain words. A failed request has no code. */
export const databaseMessage = (error: PostgrestError) =>
  !error.code ? NO_CONNECTION : /permission denied|row-level security/.test(error.message) ? 'You’re not allowed to do that.' : error.message;

/** The same for saving a form that stays open. The API refuses outright only when there is no session. */
export const saveMessage = (error: PostgrestError) =>
  /permission denied/.test(error.message)
    ? 'Nothing was saved, because you are signed out. Sign in again in another tab, then save here.'
    : /row-level security/.test(error.message)
      ? 'Nothing was saved. The plan may have ended, or you no longer have access.'
      : databaseMessage(error);
