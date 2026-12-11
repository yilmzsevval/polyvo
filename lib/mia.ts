import { isBackendConfigured, supabase } from '@/lib/supabase';

export type MiaMessage = { role: 'user' | 'assistant'; content: string };
export type MiaCorrection = { said: string; better: string; why: string };
export type MiaTurn = { reply: string; translation: string; corrections: MiaCorrection[]; finished: boolean };

/** Thrown when today's Mia time for the user's plan is used up. */
export class MiaDailyLimitError extends Error {
  constructor(
    public plan: 'free' | 'plus' | 'pro',
    public limitMinutes: number,
  ) {
    super('daily_limit');
  }
}

/** Calls the "mia" Edge Function (Claude runs on the server; the API key never reaches the app). */
export async function askMia(input: { scenario: string; isCustom: boolean; level: string; calm: boolean; history: MiaMessage[] }): Promise<MiaTurn> {
  if (!isBackendConfigured) throw new Error('Backend not configured');
  const { data, error } = await supabase.functions.invoke<MiaTurn>('mia', { body: input });
  if (error) {
    // Non-2xx responses carry the Response in error.context.
    const res: unknown = (error as { context?: unknown }).context;
    if (res instanceof Response && res.status === 429) {
      const body = await res.json().catch(() => null);
      if (body?.error === 'daily_limit') throw new MiaDailyLimitError(body.plan ?? 'free', body.limitMinutes ?? 5);
    }
    throw error;
  }
  if (!data) throw new Error('Empty response from Mia');
  return data;
}
