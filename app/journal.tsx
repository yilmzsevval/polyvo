import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { Screen } from '@/components/Screen';
import { Card, Muted, Title } from '@/components/ui';
import { journal, journalPrompt } from '@/data/mock';
import { colors, fonts, radius } from '@/theme';

// Voice journal: one minute a day; compare your first recording with today's.
// Recording (expo-audio) and AI feedback are mocked for now.
export default function Journal() {
  const [state, setState] = useState<'idle' | 'recording' | 'done'>('idle');
  const [sec, setSec] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);

  const toggle = () => {
    if (state === 'recording') {
      if (timer.current) clearInterval(timer.current);
      setState('done');
    } else {
      setSec(0);
      setState('recording');
      timer.current = setInterval(() => setSec((s) => (s >= 60 ? 60 : s + 1)), 1000);
    }
  };

  const first = journal[0];
  const latest = journal[journal.length - 1];

  return (
    <Screen back="Sesli günlük">
      <Title>Bugünün sorusu</Title>
      <Card style={{ gap: 6 }}>
        <Text style={styles.prompt}>{journalPrompt}</Text>
        <Muted>İngilizce anlat. Takılırsan Türkçe kelime kullanabilirsin, Mia İngilizcesini önerir.</Muted>
      </Card>

      <View style={styles.recArea}>
        <Text style={styles.timer}>0:{String(sec).padStart(2, '0')} / 1:00</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={state === 'recording' ? 'Kaydı bitir' : 'Kayda başla'}
          onPress={toggle}
          style={[styles.rec, state === 'recording' && styles.recOn]}>
          <SymbolView
            name={state === 'recording' ? { ios: 'stop.fill', android: 'stop', web: 'stop' } : { ios: 'mic.fill', android: 'mic', web: 'mic' }}
            tintColor={colors.white}
            size={30}
          />
        </Pressable>
        <Muted>{state === 'recording' ? 'Kaydediliyor… bitirmek için dokun' : state === 'done' ? 'Kaydedildi' : 'Kayda başlamak için dokun'}</Muted>
      </View>

      {state === 'done' ? (
        <Card style={{ gap: 8 }}>
          <Text style={styles.cardTitle}>Mia'nın geri bildirimi</Text>
          <Muted>Akıcılığın dünden iyi. 2 küçük hata hata defterine eklendi: "funny for me" yerine "funny to me", "I laughed very" yerine "I laughed a lot".</Muted>
        </Card>
      ) : null}

      <Text style={styles.section}>Gelişimin</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Compare label={`1. gün · ${first.date}`} e={first} />
        <Compare label={`${latest.day}. gün · ${latest.date}`} e={latest} highlight />
      </View>
      <Muted>İki kaydı art arda dinle: sesinin nasıl değiştiğini kendin duy.</Muted>
    </Screen>
  );
}

function Compare({ label, e, highlight }: { label: string; e: (typeof journal)[number]; highlight?: boolean }) {
  return (
    <View style={[styles.cmp, highlight && { borderColor: colors.blue, borderWidth: 1.5 }]}>
      <Text style={styles.cmpLabel}>{label}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label} kaydını dinle`} style={styles.play}>
        <SymbolView name={{ ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }} tintColor={colors.blue} size={16} />
        <Text style={styles.playText}>{e.seconds} sn</Text>
      </Pressable>
      <Row k="Telaffuz" v={e.pron} />
      <Row k="Akıcılık" v={e.fluency} />
      <Row k="Kelime" v={e.words} />
    </View>
  );
}

function Row({ k, v }: { k: string; v: number }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <Muted style={{ fontSize: 12 }}>{k}</Muted>
      <Text style={styles.val}>{v}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  prompt: { fontFamily: fonts.heading, fontSize: 19, color: colors.text },
  recArea: { alignItems: 'center', gap: 10, paddingVertical: 6 },
  timer: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  rec: { width: 84, height: 84, borderRadius: 42, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' },
  recOn: { backgroundColor: colors.navy, borderWidth: 8, borderColor: colors.blueRing },
  cardTitle: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  section: { fontFamily: fonts.bold, fontSize: 16, color: colors.text, marginTop: 4 },
  cmp: { flex: 1, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12, gap: 6 },
  cmpLabel: { fontFamily: fonts.semibold, fontSize: 12, color: colors.muted },
  play: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.blueSoft, borderRadius: 8, paddingHorizontal: 10, minHeight: 36, alignSelf: 'flex-start' },
  playText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.blue },
  val: { fontFamily: fonts.bold, fontSize: 13, color: colors.text },
});
