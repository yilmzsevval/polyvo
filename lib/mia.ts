import { isBackendConfigured, supabase } from '@/lib/supabase';

export type MiaMessage = { role: 'user' | 'assistant'; content: string };
export type MiaCorrection = { said: string; better: string; why: string };
export type MiaTurn = { reply: string; translation: string; corrections: MiaCorrection[]; finished: boolean };

/** Calls the "mia" Edge Function (Claude runs on the server; the API key never reaches the app). */
export async function askMia(input: { scenario: string; isCustom: boolean; level: string; calm: boolean; history: MiaMessage[] }): Promise<MiaTurn> {
  if (!isBackendConfigured) throw new Error('Backend not configured');
  const { data, error } = await supabase.functions.invoke<MiaTurn>('mia', { body: input });
  if (error) throw error;
  if (!data) throw new Error('Empty response from Mia');
  return data;
}
