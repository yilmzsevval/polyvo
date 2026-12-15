import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { ActivityIndicator, Alert, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BackHeader } from '@/components/BackHeader';
import { Button, Muted } from '@/components/ui';
import { PLAN_LABEL, usePlan } from '@/lib/plan';
import {
  buy,
  FALLBACK_PRICES,
  isPurchasesConfigured,
  loadPackages,
  PaidPlan,
  Period,
  restore,
  StorePackages,
} from '@/lib/purchases';
import { useSession } from '@/lib/session';
import { isBackendConfigured } from '@/lib/supabase';
import { colors, fonts, radius } from '@/theme';

// Plan contents follow the approved pricing doc (2026-12-11): https://claude.ai/artifact/UiB1hJYXc6e8huvDmcsjZ7
const PLANS: { id: PaidPlan; tagline: string; perks: string[] }[] = [
  {
    id: 'plus',
    tagline: 'Her gün daha çok konuş',
    perks: [
      'Mia ile günde 10 dakika sesli sohbet (Free: 5)',
      'Tüm hazır senaryolar',
      'Sınırsız hata defteri ve tekrar alıştırmaları',
      'Her gün ses günlüğü, ilk gün ile bugün karşılaştırması',
      'Üç aksanla gölge okuma, sınırsız tandem eşleştirme',
    ],
  },
  {
    id: 'pro',
    tagline: 'En doğal Mia, en uzun pratik',
    perks: [
      'Mia ile günde 20 dakika sesli sohbet',
      'Daha doğal Mia, daha ayrıntılı düzeltmeler',
      'Kendi senaryonu yaz (iş görüşmesi, IELTS…)',
      'Telaffuz analizi, haftalık hata raporu, öncelikli tandem',
      "Plus'taki her şey",
    ],
  },
];

const PRIVACY_URL = process.env.EXPO_PUBLIC_PRIVACY_URL ?? 'https://polyvo-app.netlify.app/privacy.html';
const UNIT_TR: Record<string, string> = { DAY: 'gün', WEEK: 'hafta', MONTH: 'ay', YEAR: 'yıl' };
const TERMS_URL = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';

export default function Paywall() {
  const { session } = useSession();
  const { plan: current, managementURL, refresh } = usePlan();
  const [period, setPeriod] = useState<Period>('yearly');
  const [selected, setSelected] = useState<PaidPlan>('plus');
  const [packages, setPackages] = useState<StorePackages>({});
  const [loading, setLoading] = useState(isPurchasesConfigured);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isPurchasesConfigured) return;
    loadPackages()
      .then(setPackages)
      .catch((e) => console.warn('[paywall] offerings', e))
      .finally(() => setLoading(false));
  }, [session?.user.id]);

  const price = (plan: PaidPlan, p: Period) => packages[`${plan}_${p}`]?.product.priceString ?? FALLBACK_PRICES[plan][p];
  const pkg = packages[`${selected}_${period}`];

  const onBuy = async () => {
    if (!isBackendConfigured || !isPurchasesConfigured) {
      Alert.alert('Yakında', 'Satın alma, uygulama mağazalara bağlandığında açılacak. Şimdilik test sürümündesin.');
      return;
    }
    if (!session) {
      // A subscription must belong to an account, so it follows the user to other devices.
      router.push('/sign-in');
      return;
    }
    if (!pkg) {
      Alert.alert('Şu an açılamadı', 'Mağaza fiyatları yüklenemedi. Biraz sonra tekrar dene.');
      return;
    }
    setBusy(true);
    const result = await buy(pkg);
    setBusy(false);
    if (result.ok) {
      await refresh();
      Alert.alert(`Polyvo ${PLAN_LABEL[result.plan]} açıldı`, 'İyi pratikler! Mia seni bekliyor.');
      router.back();
    } else if (!result.cancelled) {
      Alert.alert('Satın alma tamamlanmadı', result.message ?? 'Tekrar dene.');
    }
  };

  const onRestore = async () => {
    setBusy(true);
    try {
      const plan = await restore();
      await refresh();
      Alert.alert(plan === 'free' ? 'Aktif abonelik bulunamadı' : `Polyvo ${PLAN_LABEL[plan]} geri yüklendi`);
    } catch (e) {
      Alert.alert('Geri yükleme başarısız', e instanceof Error ? e.message : 'Tekrar dene.');
    } finally {
      setBusy(false);
    }
  };

  const yearlySaving = (plan: PaidPlan) => {
    const m = packages[`${plan}_monthly`]?.product.price ?? parseFloat(FALLBACK_PRICES[plan].monthly.slice(1));
    const y = packages[`${plan}_yearly`]?.product.price ?? parseFloat(FALLBACK_PRICES[plan].yearly.slice(1));
    return m > 0 ? Math.round((1 - y / (m * 12)) * 100) : 0;
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'bottom']}>
      <BackHeader title="Polyvo üyelik" />
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.title}>Daha çok konuş, daha hızlı ilerle</Text>
        <Muted>Şu anki üyeliğin: {PLAN_LABEL[current]}</Muted>

        <View style={styles.periods} accessibilityRole="tablist">
          {(['monthly', 'yearly'] as const).map((p) => {
            const on = p === period;
            return (
              <Pressable
                key={p}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                onPress={() => setPeriod(p)}
                style={[styles.period, on && styles.periodOn]}>
                <Text style={[styles.periodText, on && { color: colors.white }]}>{p === 'monthly' ? 'Aylık' : 'Yıllık'}</Text>
              </Pressable>
            );
          })}
        </View>

        {loading ? (
          <ActivityIndicator color={colors.blue} style={{ marginVertical: 24 }} />
        ) : (
          PLANS.map((p) => {
            const on = p.id === selected;
            const owned = current === p.id;
            return (
              <Pressable
                key={p.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                onPress={() => setSelected(p.id)}
                style={[styles.plan, on && styles.planOn]}>
                <View style={styles.planHead}>
                  <Text style={styles.planName}>{PLAN_LABEL[p.id]}</Text>
                  {owned ? <Text style={styles.badge}>Aktif</Text> : null}
                  {period === 'yearly' && !owned ? <Text style={styles.badge}>%{yearlySaving(p.id)} indirim</Text> : null}
                </View>
                <Text style={styles.price}>
                  {price(p.id, period)}
                  <Text style={styles.per}>{period === 'monthly' ? ' / ay' : ' / yıl'}</Text>
                </Text>
                {packages[`${p.id}_${period}`]?.product.introPrice?.price === 0 ? (
                  <Text style={styles.trial}>
                    İlk {packages[`${p.id}_${period}`]?.product.introPrice?.periodNumberOfUnits}{' '}
                    {UNIT_TR[packages[`${p.id}_${period}`]?.product.introPrice?.periodUnit ?? 'DAY'] ?? 'gün'} ücretsiz
                  </Text>
                ) : null}
                <Muted>{p.tagline}</Muted>
                {p.perks.map((perk) => (
                  <Text key={perk} style={styles.perk}>✓  {perk}</Text>
                ))}
              </Pressable>
            );
          })
        )}

        <Button
          label={busy ? 'Bekle…' : current === selected ? 'Zaten bu plandasın' : `${PLAN_LABEL[selected]} ile devam et`}
          onPress={busy || current === selected ? undefined : onBuy}
        />
        {busy ? <ActivityIndicator color={colors.blue} /> : null}

        <View style={styles.links}>
          <Pressable accessibilityRole="button" onPress={onRestore} disabled={busy || !isPurchasesConfigured}>
            <Text style={styles.link}>Satın alımları geri yükle</Text>
          </Pressable>
          {managementURL ? (
            <Pressable accessibilityRole="link" onPress={() => Linking.openURL(managementURL)}>
              <Text style={styles.link}>Aboneliği yönet</Text>
            </Pressable>
          ) : null}
        </View>

        <Muted style={styles.legal}>
          Ödeme {Platform.OS === 'ios' ? 'Apple Kimliği' : 'Google Play'} hesabından alınır. Abonelik, dönem bitmeden en az 24 saat
          önce iptal edilmezse aynı fiyatla otomatik yenilenir. İstediğin zaman {Platform.OS === 'ios' ? 'App Store' : 'Google Play'}{' '}
          hesap ayarlarından iptal edebilirsin.
        </Muted>
        <View style={styles.links}>
          <Pressable accessibilityRole="link" onPress={() => Linking.openURL(TERMS_URL)}>
            <Text style={styles.link}>Kullanım koşulları</Text>
          </Pressable>
          <Pressable accessibilityRole="link" onPress={() => Linking.openURL(PRIVACY_URL)}>
            <Text style={styles.link}>Gizlilik politikası</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 20, gap: 14, paddingBottom: 40 },
  title: { fontFamily: fonts.heading, fontSize: 26, color: colors.text, letterSpacing: -0.5 },
  periods: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, padding: 4 },
  period: { flex: 1, minHeight: 40, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  periodOn: { backgroundColor: colors.blue },
  periodText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
  plan: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1.5, borderColor: colors.border, padding: 16, gap: 6 },
  planOn: { borderColor: colors.blue, backgroundColor: colors.blueSoft },
  planHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  planName: { fontFamily: fonts.heading, fontSize: 20, color: colors.text },
  badge: { fontFamily: fonts.semibold, fontSize: 12, color: colors.white, backgroundColor: colors.navy, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' },
  price: { fontFamily: fonts.bold, fontSize: 22, color: colors.text },
  trial: { fontFamily: fonts.semibold, fontSize: 13, color: colors.success },
  per: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
  perk: { fontFamily: fonts.body, fontSize: 14, color: colors.text, lineHeight: 21 },
  links: { flexDirection: 'row', justifyContent: 'center', gap: 20, flexWrap: 'wrap' },
  link: { fontFamily: fonts.semibold, fontSize: 13, color: colors.blue, paddingVertical: 8 },
  legal: { fontSize: 11, textAlign: 'center', lineHeight: 16 },
});
