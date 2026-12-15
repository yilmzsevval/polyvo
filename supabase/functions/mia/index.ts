// Mia: Polyvo's AI conversation partner, as a Supabase Edge Function.
// The Anthropic API key stays on the server (secret ANTHROPIC_API_KEY); the app never sees it.
//
// Request (POST, with the user's Supabase session as Bearer token):
//   { scenario: string, isCustom?: boolean, level: "A1".."C2", calm?: boolean,
//     history: { role: "user" | "assistant", content: string }[] }
// Response: { reply: string, translation: string, corrections: { said, better, why }[], finished: boolean }
// Corrections are also saved to the user's mistake notebook.

import Anthropic from 'npm:@anthropic-ai/sdk@1.20.0';
import { betaZodOutputFormat } from 'npm:@anthropic-ai/sdk@1.20.0/helpers/beta/zod';
import { z } from 'npm:zod@4';
import { createClient } from 'npm:@supabase/supabase-js@2';

const MiaTurn = z.object({
  reply: z.string().describe('Mia’s next line, in English, at the learner’s level.'),
  translation: z.string().describe('Turkish translation of reply.'),
  corrections: z
    .array(
      z.object({
        said: z.string().describe('The learner’s original sentence (only sentences with a real mistake).'),
        better: z.string().describe('A natural, correct version.'),
        why: z.string().describe('One short sentence in Turkish explaining the rule.'),
      }),
    )
    .describe('Mistakes in the learner’s LAST message only. Empty if none.'),
  finished: z.boolean().describe('True when the scenario has reached a natural end.'),
});

const LEVEL_STYLE: Record<string, string> = {
  A1: 'Use very short sentences, the most common 500 words, present tense. Speak slowly.',
  A2: 'Use short sentences and everyday vocabulary; simple past and future are fine.',
  B1: 'Use natural everyday English with some idioms; keep sentences clear.',
  B2: 'Speak naturally at normal speed; use idioms and a range of tenses.',
  C1: 'Speak as with a fluent colleague; nuanced vocabulary is welcome.',
  C2: 'Speak as with a native speaker.',
};

const anthropic = new Anthropic(); // reads ANTHROPIC_API_KEY from the function's secrets

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

/** Public client key: legacy SUPABASE_ANON_KEY, or the first key in SUPABASE_PUBLISHABLE_KEYS (new API keys). */
function publicKey(): string {
  const anon = Deno.env.get('SUPABASE_ANON_KEY');
  if (anon) return anon;
  const raw = Deno.env.get('SUPABASE_PUBLISHABLE_KEYS') ?? Deno.env.get('SUPABASE_PUBLISHABLE_KEY') ?? '';
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed === 'string') return parsed;
    const first = Array.isArray(parsed) ? parsed[0] : Object.values(parsed ?? {})[0];
    if (typeof first === 'string') return first;
  } catch {
    // not JSON: a plain key
  }
  return raw;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  const auth = req.headers.get('Authorization');
  if (!auth) return json({ error: 'not signed in' }, 401);

  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, publicKey(), {
    global: { headers: { Authorization: auth } },
  });
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) return json({ error: 'not signed in' }, 401);

  let body: { scenario?: string; isCustom?: boolean; level?: string; calm?: boolean; history?: { role: 'user' | 'assistant'; content: string }[] };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'invalid JSON' }, 400);
  }
  const scenario = (body.scenario ?? '').slice(0, 300);
  const level = body.level && LEVEL_STYLE[body.level] ? body.level : 'A2';
  const history = (body.history ?? []).slice(-30).map((m) => ({ role: m.role, content: String(m.content).slice(0, 2000) }));
  if (!scenario) return json({ error: 'scenario required' }, 400);

  const system = [
    'You are Mia, a warm, patient English conversation partner in the Polyvo app. The learner is a Turkish speaker.',
    `Role-play this scenario with the learner: "${scenario}". Play the other person in the scene and stay in character.`,
    LEVEL_STYLE[level],
    'Keep each reply to one or two sentences and end with something the learner can respond to.',
    'Never switch to Turkish in reply; translation goes in the translation field.',
    body.calm
      ? 'Calm mode is on: the learner is nervous. Be extra encouraging. Still report corrections in the corrections field, but do not mention mistakes in reply.'
      : 'You may gently model the correct form in your reply, but keep the conversation flowing.',
    history.length === 0 ? 'Start the scene with your opening line.' : '',
  ]
    .filter(Boolean)
    .join('\n');

  const messages: Anthropic.Beta.BetaMessageParam[] =
    history.length === 0 ? [{ role: 'user', content: '(The learner is ready. Begin.)' }] : history;

  try {
    const response = await anthropic.beta.messages.parse({
      model: 'claude-opus-5-5',
      max_tokens: 2000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low', format: betaZodOutputFormat(MiaTurn) },
      system,
      messages,
    });

    if (response.stop_reason === 'refusal' || !response.parsed_output) {
      return json({ reply: 'Let’s try that again. What would you like to say?', translation: 'Tekrar deneyelim. Ne söylemek istersin?', corrections: [], finished: false });
    }
    const turn = response.parsed_output;

    if (turn.corrections.length > 0) {
      await supabase.from('mistakes').insert(
        turn.corrections.map((c) => ({ user_id: user.id, said: c.said, better: c.better, why: c.why, source: scenario.slice(0, 80) })),
      );
    }
    return json(turn);
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) return json({ error: 'busy, try again' }, 429);
    if (err instanceof Anthropic.APIError) return json({ error: `AI error ${err.status}` }, 502);
    throw err;
  }
});

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
}
