import { Redirect, router } from 'expo-router';
import { useSession } from '@/lib/session';
import { isBackendConfigured } from '@/lib/supabase';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SymbolView } from 'expo-symbols';
import { Button, Muted } from '@/components/ui';
import { colors, fonts, radius } from '@/theme';

// Welcome screen. Without backend keys (.env) the buttons open the demo with sample data.
export default function Welcome() {
  const { session } = useSession();
  if (session) return <Redirect href="/learn" />;
  const signIn = () => router.push('/sign-in');
  const start = () => (isBackendConfigured ? signIn() : router.replace('/learn'));
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.brand}>
          <View style={styles.logo}>
            <SymbolView name={{ ios: 'bubble.left.fill', android: 'chat_bubble', web: 'chat_bubble' }} tintColor={colors.white} size={22} />
          </View>
          <Text style={styles.brandText}>Polyvo</Text>
        </View>

        <View style={styles.hero}>
          <View style={[styles.bubble, styles.aiBubble]}>
            <Text style={styles.aiText}>Hi! Where are you from?</Text>
          </View>
          <View style={[styles.bubble, styles.meBubble]}>
            <Text style={styles.meText}>I'm from Türkiye!</Text>
          </View>
          <View style={styles.scoreChip}>
            <Text style={styles.scoreText}>Telaffuz 92 · Harika!</Text>
          </View>
        </View>

        <View>
          <Text style={styles.h1}>Konuşarak öğren, her gün bir adım.</Text>
          <Muted style={styles.lead}>Yapay zekâ partnerinle sesli pratik yap, seviyendeki gruplara katıl, A1'den C2'ye ilerle.</Muted>
        </View>

        <View style={styles.lang}>
          <View style={styles.langBadge}>
            <Text style={styles.langBadgeText}>EN</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Muted style={{ fontSize: 12 }}>Öğrenmek istediğin dil</Muted>
            <Text style={styles.langName}>İngilizce</Text>
          </View>
          <Muted style={{ fontSize: 12 }}>Yakında: DE, ES, FR</Muted>
        </View>

        <View style={styles.actions}>
          <Button label="Seviyemi bul · 5 dakika" onPress={start} />
          <Button label="Apple ile devam et" variant="secondary" onPress={signIn} />
          <Button label="E-posta ya da Google ile giriş" variant="secondary" onPress={signIn} />
          <Muted style={styles.legal}>Devam ederek Kullanım Koşulları ve Gizlilik Politikası'nı kabul edersin.</Muted>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { flexGrow: 1, padding: 24, gap: 18 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' },
  brandText: { fontFamily: fonts.heading, fontSize: 26, color: colors.text },
  hero: { backgroundColor: colors.blue, borderRadius: 28, padding: 22, gap: 10 },
  bubble: { paddingHorizontal: 14, paddingVertical: 10, maxWidth: '85%' },
  aiBubble: { alignSelf: 'flex-start', backgroundColor: colors.white, borderRadius: 16, borderBottomLeftRadius: 4 },
  meBubble: { alignSelf: 'flex-end', backgroundColor: colors.navy, borderRadius: 16, borderBottomRightRadius: 4 },
  aiText: { fontFamily: fonts.body, fontSize: 15, color: colors.text },
  meText: { fontFamily: fonts.body, fontSize: 15, color: colors.white },
  scoreChip: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  scoreText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.white },
  h1: { fontFamily: fonts.heading, fontSize: 32, lineHeight: 36, color: colors.text, letterSpacing: -0.6 },
  lead: { marginTop: 10, fontSize: 15, lineHeight: 22 },
  lang: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12 },
  langBadge: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' },
  langBadgeText: { fontFamily: fonts.bold, fontSize: 13, color: colors.blue },
  langName: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  actions: { marginTop: 'auto', gap: 10 },
  legal: { textAlign: 'center', fontSize: 12 },
});
