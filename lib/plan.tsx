import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { useSession } from '@/lib/session';
import { isBackendConfigured, supabase } from '@/lib/supabase';
import {
  getCustomerInfo,
  higherPlan,
  onCustomerInfo,
  Plan,
  planFromCustomerInfo,
  syncPurchasesUser,
} from '@/lib/purchases';

type PlanState = {
  /** The user's membership: the higher of what the server (profiles.plan) and the store report. */
  plan: Plan;
  /** Store page where the user can cancel or change the subscription. */
  managementURL: string | null;
  refresh: () => Promise<void>;
};

const PlanContext = createContext<PlanState>({ plan: 'free', managementURL: null, refresh: async () => {} });

export function PlanProvider({ children }: { children: ReactNode }) {
  const { session } = useSession();
  const userId = session?.user.id ?? null;
  const [serverPlan, setServerPlan] = useState<Plan>('free');
  const [storePlan, setStorePlan] = useState<Plan>('free');
  const [managementURL, setManagementURL] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const info = await getCustomerInfo();
    setStorePlan(planFromCustomerInfo(info));
    setManagementURL(info?.managementURL ?? null);
    if (isBackendConfigured && userId) {
      const { data } = await supabase.from('profiles').select('plan').eq('id', userId).maybeSingle();
      setServerPlan((data?.plan as Plan | undefined) ?? 'free');
    } else {
      setServerPlan('free');
    }
  }, [userId]);

  useEffect(() => {
    let off = () => {};
    syncPurchasesUser(userId).then(() => {
      refresh();
      off = onCustomerInfo((info) => {
        setStorePlan(planFromCustomerInfo(info));
        setManagementURL(info.managementURL ?? null);
        // The webhook updates profiles.plan a few seconds after a purchase; read it again then.
        setTimeout(refresh, 5000);
      });
    });
    return () => off();
  }, [userId, refresh]);

  return (
    <PlanContext.Provider value={{ plan: higherPlan(serverPlan, storePlan), managementURL, refresh }}>
      {children}
    </PlanContext.Provider>
  );
}

export const usePlan = () => useContext(PlanContext);

export const PLAN_LABEL: Record<Plan, string> = { free: 'Free', plus: 'Plus', pro: 'Pro' };
