import { useState } from 'react';
import { router } from 'expo-router';
import { ActivityIndicator, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BackHeader } from '@/components/BackHeader';
import { Button, Muted, Title } from '@/components/ui';
import { sendEmailCode, signInWithProvider, verifyEmailCode } from '@/lib/auth';
import { isBackendConfigured } from '@/lib/supabase';
import { colors, fonts, radius } from '@/theme';

export default function SignIn() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Bir şeyler ters gitti, tekrar dene.');
    } finally {
      setBusy(false);
    }
  };

  const done = () => router.replace('/learn');

  if (!isBackendConfigured) {
    return (
      <SafeAreaView style={styles.safe}>
        <BackHeader title="Giriş" />
        <View style={styles.body}>
          <Title>Demo modu</Title>
          <Muted>Sunucu ayarları (.env) henüz girilmedi. Uygulama örnek verilerle çalışıyor.</Muted>
          <Button label="Demo ile devam et" onPress={done} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <BackHeader title="Giriş" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.body}>
        <Title>{step === 'email' ? 'E-postanla giriş yap' : 'Kodu gir'}</Title>
        <Muted>
          {step === 'email' ? 'Sana 6 haneli bir kod göndereceğiz. Şifre yok.' : `${email} adresine gelen 6 haneli kodu yaz.`}
        </Muted>

        {step === 'email' ? (
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="ornek@mail.com"
            placeholderTextColor={colors.muted}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            style={styles.input}
            accessibilityLabel="E-posta"
          />
        ) : (
          <TextInput
            value={code}
            onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))}
            placeholder="123456"
            placeholderTextColor={colors.muted}
            keyboardType="number-pad"
            autoComplete="one-time-code"
            style={[styles.input, styles.code]}
            accessibilityLabel="Doğrulama kodu"
          />
        )}

        {error ? <Text style={styles.error}>{error}</Text> : null}
        {busy ? <ActivityIndicator color={colors.blue} /> : null}

        {step === 'email' ? (
          <Button label="Kodu gönder" onPress={() => run(async () => { await sendEmailCode(email.trim()); setStep('code'); })} />
        ) : (
          <Button label="Giriş yap" onPress={() => run(async () => { await verifyEmailCode(email.trim(), code); done(); })} />
        )}

        <View style={styles.or}>
          <View style={styles.line} />
          <Muted>ya da</Muted>
          <View style={styles.line} />
        </View>
        <Button label="Apple ile devam et" variant="secondary" onPress={() => run(async () => { if (await signInWithProvider('apple')) done(); })} />
        <Button label="Google ile devam et" variant="secondary" onPress={() => run(async () => { if (await signInWithProvider('google')) done(); })} />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { flex: 1, padding: 24, gap: 14 },
  input: { minHeight: 52, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 14, fontFamily: fonts.body, fontSize: 16, color: colors.text, backgroundColor: colors.surface },
  code: { fontFamily: fonts.bold, fontSize: 24, letterSpacing: 8, textAlign: 'center' },
  error: { fontFamily: fonts.medium, fontSize: 13, color: '#B42318' },
  or: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 4 },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
});
