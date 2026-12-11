import * as WebBrowser from 'expo-web-browser';
import { makeRedirectUri } from 'expo-auth-session';
import { supabase } from '@/lib/supabase';

WebBrowser.maybeCompleteAuthSession();

/** Step 1 of e-mail login: Supabase sends a 6-digit code. Works in Expo Go, no deep link needed. */
export async function sendEmailCode(email: string) {
  const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
  if (error) throw error;
}

/** Step 2: verify the code the user typed. */
export async function verifyEmailCode(email: string, token: string) {
  const { error } = await supabase.auth.verifyOtp({ email, token, type: 'email' });
  if (error) throw error;
}

/**
 * Apple / Google sign-in through Supabase OAuth in an in-app browser.
 * Needs the provider enabled in Supabase and the redirect URL "polyvo://auth" allowed (see docs/SETUP.md).
 */
export async function signInWithProvider(provider: 'apple' | 'google') {
  const redirectTo = makeRedirectUri({ scheme: 'polyvo', path: 'auth' });
  const { data, error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo, skipBrowserRedirect: true } });
  if (error) throw error;

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success') return false;

  const params = new URL(result.url.replace('#', '?')).searchParams;
  const code = params.get('code');
  if (code) {
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
    if (exchangeError) throw exchangeError;
    return true;
  }
  const access_token = params.get('access_token');
  const refresh_token = params.get('refresh_token');
  if (access_token && refresh_token) {
    const { error: setError } = await supabase.auth.setSession({ access_token, refresh_token });
    if (setError) throw setError;
    return true;
  }
  return false;
}
