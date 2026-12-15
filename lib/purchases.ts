// In-app subscriptions (Plus / Pro) through RevenueCat.
//
// RevenueCat talks to the App Store and Google Play, and tells our server about every change
// with a webhook (supabase/functions/revenuecat-webhook). The server writes profiles.plan,
// which is what the Mia limits and model choice read. The app also reads the plan from
// RevenueCat directly, so a purchase unlocks at once, before the webhook arrives.
//
// Keys (public SDK keys, safe in the app) come from .env:
//   EXPO_PUBLIC_REVENUECAT_APPLE_KEY   appl_...
//   EXPO_PUBLIC_REVENUECAT_GOOGLE_KEY  goog_...
//   EXPO_PUBLIC_REVENUECAT_TEST_KEY    test_... (optional: Expo Go uses RevenueCat's Test Store)
// Without keys the paywall shows the approved prices and explains that buying is not live yet.

import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';
import Purchases, {
  CustomerInfo,
  LOG_LEVEL,
  PACKAGE_TYPE,
  PURCHASES_ERROR_CODE,
  PurchasesPackage,
} from 'react-native-purchases';

export type Plan = 'free' | 'plus' | 'pro';
export type PaidPlan = Exclude<Plan, 'free'>;
export type Period = 'monthly' | 'yearly';

/** RevenueCat entitlement identifiers. Pro products unlock "pro", Plus products unlock "plus". */
export const ENTITLEMENT: Record<PaidPlan, string> = { plus: 'plus', pro: 'pro' };

const RANK: Record<Plan, number> = { free: 0, plus: 1, pro: 2 };
export const higherPlan = (a: Plan, b: Plan): Plan => (RANK[a] >= RANK[b] ? a : b);

const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

function apiKey(): string | undefined {
  if (Platform.OS === 'web') return undefined;
  if (isExpoGo) return process.env.EXPO_PUBLIC_REVENUECAT_TEST_KEY || undefined;
  return (
    (Platform.OS === 'ios'
      ? process.env.EXPO_PUBLIC_REVENUECAT_APPLE_KEY
      : process.env.EXPO_PUBLIC_REVENUECAT_GOOGLE_KEY) || undefined
  );
}

/** False until the RevenueCat key for this platform is in .env (and always on web). */
export const isPurchasesConfigured = Boolean(apiKey());

let configured = false;
let currentUser: string | null = null;

/**
 * Called whenever the signed-in user changes. Purchases are always tied to the Supabase user id,
 * so a subscription follows the account across devices and the webhook knows whose plan to change.
 */
export async function syncPurchasesUser(userId: string | null): Promise<void> {
  const key = apiKey();
  if (!key) return;
  try {
    if (!configured) {
      if (__DEV__) Purchases.setLogLevel(LOG_LEVEL.INFO);
      Purchases.configure({ apiKey: key, appUserID: userId });
      configured = true;
      currentUser = userId;
      return;
    }
    if (userId === currentUser) return;
    currentUser = userId;
    if (userId) await Purchases.logIn(userId);
    else if (!(await Purchases.isAnonymous())) await Purchases.logOut();
  } catch (e) {
    console.warn('[purchases] could not sync user', e);
  }
}

/** Highest active plan in RevenueCat's customer info. */
export function planFromCustomerInfo(info: CustomerInfo | null | undefined): Plan {
  const active = info?.entitlements.active ?? {};
  if (active[ENTITLEMENT.pro]) return 'pro';
  if (active[ENTITLEMENT.plus]) return 'plus';
  return 'free';
}

/** Which plan and billing period a store package sells, read from its product id and package type. */
export function describePackage(p: PurchasesPackage): { plan: PaidPlan; period: Period } | null {
  const id = p.product.identifier.toLowerCase();
  const plan: PaidPlan | null = /(^|[_.:-])pro($|[_.:-])/.test(id) ? 'pro' : /(^|[_.:-])plus($|[_.:-])/.test(id) ? 'plus' : null;
  if (!plan) return null;
  if (p.packageType === PACKAGE_TYPE.MONTHLY || /month/.test(id)) return { plan, period: 'monthly' };
  if (p.packageType === PACKAGE_TYPE.ANNUAL || /(year|annual)/.test(id)) return { plan, period: 'yearly' };
  return null;
}

export type StorePackages = Partial<Record<`${PaidPlan}_${Period}`, PurchasesPackage>>;

/** Plus and Pro packages from the current offering, keyed like "plus_monthly". */
export async function loadPackages(): Promise<StorePackages> {
  if (!configured) return {};
  const offerings = await Purchases.getOfferings();
  const out: StorePackages = {};
  for (const p of offerings.current?.availablePackages ?? []) {
    const d = describePackage(p);
    if (d) out[`${d.plan}_${d.period}`] = p;
  }
  return out;
}

export type PurchaseOutcome = { ok: true; plan: Plan } | { ok: false; cancelled: boolean; message?: string };

export async function buy(p: PurchasesPackage): Promise<PurchaseOutcome> {
  try {
    const { customerInfo } = await Purchases.purchasePackage(p);
    return { ok: true, plan: planFromCustomerInfo(customerInfo) };
  } catch (e) {
    const err = e as { code?: string; userCancelled?: boolean | null; message?: string };
    const cancelled = Boolean(err.userCancelled) || err.code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR;
    return { ok: false, cancelled, message: err.message };
  }
}

export async function restore(): Promise<Plan> {
  if (!configured) return 'free';
  return planFromCustomerInfo(await Purchases.restorePurchases());
}

export async function getCustomerInfo(): Promise<CustomerInfo | null> {
  if (!configured) return null;
  try {
    return await Purchases.getCustomerInfo();
  } catch {
    return null;
  }
}

export function onCustomerInfo(listener: (info: CustomerInfo) => void): () => void {
  if (!configured) return () => {};
  Purchases.addCustomerInfoUpdateListener(listener);
  return () => Purchases.removeCustomerInfoUpdateListener(listener);
}

/**
 * Approved launch prices (2026-12-11), shown when the store prices can't be loaded
 * (demo mode, web, Expo Go without a test key). Real prices always come from the store.
 */
export const FALLBACK_PRICES: Record<PaidPlan, Record<Period, string>> = {
  plus: { monthly: '$5.99', yearly: '$34.99' },
  pro: { monthly: '$11.99', yearly: '$79.99' },
};
