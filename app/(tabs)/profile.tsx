import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { Button, Card, Muted, Toggle } from '@/components/ui';
import { router } from 'expo-router';
import { user } from '@/data/mock';
import { useSession } from '@/lib/session';
import { isBackendConfigured, supabase } from '@/lib/supabase';
import { colors, fonts, radius } from '@/theme';

const TIMES = ['08:00', '12:30', '20:00', '22:00'];

// Profile, membership (Free / Plus / Pro) and reminder settings.
// Reminders will be scheduled with expo-notifications in the next step.
export default function Profile() {
  const { session } = useSession();
  const [time, setTime] = useState('20:00');
  const [on, setOn] = useState({ daily: true, streak: true, review: true });

  const rows: { key: keyof typeof on; name: string; note: string }[] = [
    { key: 'daily', name: 'Günlük ders', note: `Her gün ${time}'de` },
    { key: 'streak', name: 'Seri koruma', note: 'Gün bitmeden 2 saat önce' },
    { key: 'review', name: 'Kelime tekrarı', note: 'Unutmak üzere olduğun kelimeler' },
  ];

  return (
    <Screen>
      <View style={styles.head}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{user.name[0]}</Text>
        </View>
        <View>
          <Text style={styles.name}>{user.name}</Text>
          <Muted>İngilizce · {user.level} · Free üye</Muted>
        </View>
      </View>

      <View style={styles.stats}>
        <Stat value={String(user.streakDays)} label="gün seri" />
        <Stat value={user.xp.toLocaleString('tr-TR')} label="XP" />
        <Stat value={String(user.words)} label="kelime" />
      </View>

      <View style={styles.plus}>
        <Text style={styles.plusKicker}>POLYVO PLUS</Text>
        <Text style={styles.plusTitle}>Daha çok konuş, reklamsız öğren</Text>
        <Text style={styles.plusBody}>Günde 30 dk yapay zekâ konuşması · Tüm seviyeler · Grup kurma · Çevrimdışı ders</Text>
        <Button label="7 gün ücretsiz dene" variant="inverse" />
        <Text style={styles.plusFoot}>Pro: sınırsız konuşma ve canlı sesli odalar</Text>
      </View>

      <Text style={styles.section}>Hatırlatmalar</Text>
      <View style={styles.times}>
        {TIMES.map((t) => {
          const active = t === time;
          return (
            <Pressable
              key={t}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => setTime(t)}
              style={[styles.time, active ? styles.timeOn : styles.timeOff]}>
              <Text style={[styles.timeText, { color: active ? colors.white : colors.text }]}>{t}</Text>
            </Pressable>
          );
        })}
      </View>
      <Card style={{ paddingVertical: 4 }}>
        {rows.map((r, i) => (
          <View key={r.key} style={[styles.row, i < rows.length - 1 && styles.divider]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowName}>{r.name}</Text>
              <Muted style={{ fontSize: 12 }}>{r.note}</Muted>
            </View>
            <Toggle label={r.name} value={on[r.key]} onChange={(v) => setOn({ ...on, [r.key]: v })} />
          </View>
        ))}
      </Card>

      {isBackendConfigured ? (
        session ? (
          <View style={{ gap: 6 }}>
            <Muted style={{ textAlign: 'center' }}>{session.user.email}</Muted>
            <Button label="Çıkış yap" variant="secondary" onPress={() => supabase.auth.signOut().then(() => router.replace('/'))} />
          </View>
        ) : (
          <Button label="Giriş yap ya da hesap oluştur" onPress={() => router.push('/sign-in')} />
        )
      ) : (
        <Muted style={{ textAlign: 'center' }}>Demo modu: veriler örnek, hesap bağlı değil.</Muted>
      )}
    </Screen>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <Card style={styles.stat}>
      <Text style={styles.statVal}>{value}</Text>
      <Muted style={{ fontSize: 12 }}>{label}</Muted>
    </Card>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fonts.bold, fontSize: 22, color: colors.white },
  name: { fontFamily: fonts.heading, fontSize: 22, color: colors.text },
  stats: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, padding: 12, alignItems: 'center', borderRadius: radius.md },
  statVal: { fontFamily: fonts.bold, fontSize: 18, color: colors.text },
  plus: { backgroundColor: colors.navy, borderRadius: radius.lg, padding: 18, gap: 10 },
  plusKicker: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1, color: '#BFD4F7' },
  plusTitle: { fontFamily: fonts.heading, fontSize: 19, color: colors.white },
  plusBody: { fontFamily: fonts.body, fontSize: 13, lineHeight: 20, color: '#DCE7FA' },
  plusFoot: { fontFamily: fonts.body, fontSize: 12, color: '#BFD4F7', textAlign: 'center' },
  section: { fontFamily: fonts.bold, fontSize: 16, color: colors.text, marginTop: 4 },
  times: { flexDirection: 'row', gap: 6 },
  time: { flex: 1, minHeight: 42, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  timeOn: { backgroundColor: colors.blue },
  timeOff: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  timeText: { fontFamily: fonts.semibold, fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  rowName: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
});
