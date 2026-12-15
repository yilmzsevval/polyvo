// RevenueCat webhook: keeps profiles.plan in step with the App Store and Google Play.
//
// RevenueCat dashboard › Integrations › Webhooks:
//   URL                   https://<project>.supabase.co/functions/v1/revenuecat-webhook
//   Authorization header  the shared value stored in the database (private.app_secrets,
//                         name 'revenuecat_webhook_auth'; see migration 0004), or the
//                         REVENUECAT_WEBHOOK_AUTH function secret if that is set
// Deploy with verify_jwt = false (RevenueCat sends no Supabase token; the header above is the check).
//
// The app logs in to RevenueCat with the Supabase user id, so app_user_id (or one of its
// aliases) is the profiles.id to update. Entitlements: "plus" and "pro".

import { createClient } from 'npm:@supabase/supabase-js@2';

type Plan = 'free' | 'plus' | 'pro';
type Mode = 'set' | 'upgrade' | 'expire' | 'log';

type RcEvent = {
  id: string;
  type: string;
  app_user_id?: string;
  original_app_user_id?: string;
  aliases?: string[];
  entitlement_ids?: string[] | null;
  product_id?: string;
  new_product_id?: string;
  expiration_at_ms?: number | null;
  event_timestamp_ms?: number;
  environment?: string;
  transferred_from?: string[];
  transferred_to?: string[];
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Service role key: legacy SUPABASE_SERVICE_ROLE_KEY, or the first of SUPABASE_SECRET_KEYS (new API keys). */
function serviceKey(): string {
  const legacy = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (legacy) return legacy;
  const raw = Deno.env.get('SUPABASE_SECRET_KEYS') ?? Deno.env.get('SUPABASE_SECRET_KEY') ?? '';
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed === 'string') return parsed;
    const first = Array.isArray(parsed) ? parsed[0] : Object.values(parsed ?? {})[0];
    if (typeof first === 'string') return first;
  } catch {
    // a plain key
  }
  return raw;
}

const admin = createClient(Deno.env.get('SUPABASE_URL')!, serviceKey(), {
  auth: { persistSession: false, autoRefreshToken: false },
});

/** Plan sold by a product id such as "polyvo_pro_yearly" or "polyvo_plus:monthly". */
function planFromProduct(id?: string | null): Plan | null {
  const s = (id ?? '').toLowerCase();
  if (/(^|[_.:-])pro($|[_.:-])/.test(s)) return 'pro';
  if (/(^|[_.:-])plus($|[_.:-])/.test(s)) return 'plus';
  return null;
}

function planOf(e: RcEvent, productId = e.product_id): Plan | null {
  const ents = e.entitlement_ids ?? [];
  if (ents.includes('pro')) return 'pro';
  if (ents.includes('plus')) return 'plus';
  return planFromProduct(productId);
}

function userIdsOf(e: RcEvent): string[] {
  const ids = [e.app_user_id, e.original_app_user_id, ...(e.aliases ?? [])].filter((x): x is string => !!x && UUID.test(x));
  return [...new Set(ids)];
}

/** Constant-time string comparison. */
function safeEqual(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

let storedAuth: string | null = null;

async function authorized(got: string): Promise<boolean> {
  if (!got) return false;
  const fromEnv = Deno.env.get('REVENUECAT_WEBHOOK_AUTH');
  if (fromEnv) return safeEqual(got, fromEnv);
  if (storedAuth === null) {
    const { data, error } = await admin.rpc('revenuecat_webhook_auth');
    if (error || typeof data !== 'string' || !data) return false;
    storedAuth = data;
  }
  return safeEqual(got, storedAuth);
}

async function apply(e: RcEvent, user: string | null, mode: Mode, plan: Plan | null) {
  const { data, error } = await admin.rpc('apply_billing_event', {
    // A TRANSFER touches two users; give each its own row.
    p_event_id: user && (e.type === 'TRANSFER') ? `${e.id}:${user}` : e.id,
    p_type: e.type,
    p_app_user_id: e.app_user_id ?? null,
    p_user: user,
    p_mode: mode,
    p_plan: plan ?? 'free',
    p_expires_at: e.expiration_at_ms ? new Date(e.expiration_at_ms).toISOString() : null,
    p_event_ms: e.event_timestamp_ms ?? Date.now(),
    p_payload: e,
  });
  if (error) throw error;
  return data as string;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('method not allowed', { status: 405 });

  const got = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!(await authorized(got))) return new Response('unauthorized', { status: 401 });

  let e: RcEvent;
  try {
    e = (await req.json()).event;
    if (!e?.id || !e?.type) throw new Error('no event');
  } catch {
    return new Response('bad request', { status: 400 });
  }

  // Sandbox purchases (TestFlight, Play internal testing) change plans too, so testers can try
  // the paid features. Set REVENUECAT_IGNORE_SANDBOX=true after launch to log them only.
  const ignoreSandbox = Deno.env.get('REVENUECAT_IGNORE_SANDBOX') === 'true' && e.environment === 'SANDBOX';

  try {
    const results: string[] = [];
    if (e.type === 'TEST') {
      results.push(await apply(e, null, 'log', null));
    } else if (e.type === 'TRANSFER') {
      // Purchases moved to another account (e.g. restore on a different login).
      const plan = planOf(e);
      for (const from of (e.transferred_from ?? []).filter((x) => UUID.test(x))) {
        for (const p of ['pro', 'plus'] as const) results.push(await apply({ ...e, id: `${e.id}:${p}` }, from, ignoreSandbox ? 'log' : 'expire', p));
      }
      for (const to of (e.transferred_to ?? []).filter((x) => UUID.test(x))) {
        results.push(await apply(e, to, ignoreSandbox || !plan ? 'log' : 'set', plan));
      }
    } else {
      const user = userIdsOf(e)[0] ?? null;
      let mode: Mode = 'log';
      let plan = planOf(e);
      switch (e.type) {
        case 'INITIAL_PURCHASE':
        case 'RENEWAL':
        case 'UNCANCELLATION':
        case 'NON_RENEWING_PURCHASE':
        case 'SUBSCRIPTION_EXTENDED':
        case 'TEMPORARY_ENTITLEMENT_GRANT':
        case 'REFUND_REVERSED':
          mode = 'set';
          break;
        case 'PRODUCT_CHANGE':
          // Upgrades apply at once; downgrades arrive later as a RENEWAL of the new product.
          plan = planFromProduct(e.new_product_id) ?? null;
          mode = 'upgrade';
          break;
        case 'EXPIRATION':
          mode = 'expire';
          break;
        default:
          // CANCELLATION, BILLING_ISSUE, SUBSCRIPTION_PAUSED, ...: access lasts until EXPIRATION.
          mode = 'log';
      }
      if (!plan || ignoreSandbox) mode = 'log';
      results.push(await apply(e, user, mode, plan));
    }
    return Response.json({ ok: true, results });
  } catch (err) {
    console.error('[revenuecat-webhook]', e.type, e.id, err);
    // 500 makes RevenueCat retry later.
    return Response.json({ ok: false }, { status: 500 });
  }
});
