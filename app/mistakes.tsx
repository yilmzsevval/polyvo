import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { Screen } from '@/components/Screen';
import { Button, Card, Muted, Title } from '@/components/ui';
import { Mistake, mistakes as sampleMistakes } from '@/data/mock';
import { useSession } from '@/lib/session';
import { isBackendConfigured, supabase } from '@/lib/supabase';
import { colors, fonts, radius } from '@/theme';

// Personal mistake notebook: errors collected from the user's own conversations,
// reviewed as cards (say the sentence correctly, then reveal).
export default function Mistakes() {
  const { session } = useSession();
  const [mistakes, setMistakes] = useState<Mistake[]>(sampleMistakes);

  // Live: the user's own notebook, filled by Mia from their conversations.
  useEffect(() => {
    if (!isBackendConfigured || !session) return;
    supabase
      .from('mistakes')
      .select('id, said, better, why, source, times_seen')
      .is('learned_at', null)
      .order('times_seen', { ascending: false })
      .limit(50)
      .then(({ data }) => {
        if (data) setMistakes(data.map((m) => ({ id: m.id, said: m.said, better: m.better, why: m.why, from: m.source, count: m.times_seen })));
      });
  }, [session]);

  const [mode, setMode] = useState<'list' | 'review'>('list');
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [learned, setLearned] = useState<Record<string, boolean>>({});

  const queue = mistakes.filter((m) => !learned[m.id]);
  const current = queue[index % Math.max(queue.length, 1)];

  const next = (gotIt: boolean) => {
    if (gotIt && current) {
      setLearned({ ...learned, [current.id]: true });
      if (isBackendConfigured && session) supabase.from('mistakes').update({ learned_at: new Date().toISOString() }).eq('id', current.id).then(() => {});
    }
    else setIndex(index + 1);
    setRevealed(false);
  };

  return (
    <Screen back="Hata defteri">
      <Title>Senin hataların</Title>
      <Muted>Konuşmalarından, günlüğünden ve gruplardan otomatik toplandı. En sık yaptığın hatalar üstte.</Muted>

      {mode === 'list' ? (
        <>
          <Button label={`${queue.length} kartı tekrar et`} onPress={() => { setMode('review'); setIndex(0); setRevealed(false); }} />
          {[...mistakes].sort((a, b) => b.count - a.count).map((m) => (
            <Card key={m.id} style={{ gap: 8, opacity: learned[m.id] ? 0.55 : 1 }}>
              <View style={styles.line}>
                <SymbolView name={{ ios: 'xmark', android: 'close', web: 'close' }} tintColor="#B42318" size={14} />
                <Text style={[styles.said]}>{m.said}</Text>
              </View>
              <View style={styles.line}>
                <SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} tintColor={colors.successText} size={14} />
                <Text style={styles.better}>{m.better}</Text>
              </View>
              <Muted style={{ fontSize: 12 }}>{m.why}</Muted>
              <View style={styles.meta}>
                <Text style={styles.metaText}>{m.from}</Text>
                <Text style={styles.metaText}>{learned[m.id] ? 'Öğrenildi' : `${m.count} kez`}</Text>
              </View>
            </Card>
          ))}
        </>
      ) : current ? (
        <View style={{ gap: 14 }}>
          <Muted>Kart {Math.min(index % queue.length, queue.length - 1) + 1} / {queue.length}</Muted>
          <View style={styles.flash}>
            <Text style={styles.flashLabel}>BU CÜMLEYİ DOĞRU SÖYLE</Text>
            <Text style={styles.flashSaid}>{current.said}</Text>
            {revealed ? (
              <View style={styles.answer}>
                <Text style={styles.flashBetter}>{current.better}</Text>
                <Text style={styles.flashWhy}>{current.why}</Text>
              </View>
            ) : null}
          </View>
          {revealed ? (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button label="Tekrar göster" variant="secondary" style={{ flex: 1 }} onPress={() => next(false)} />
              <Button label="Doğru söyledim" style={{ flex: 1 }} onPress={() => next(true)} />
            </View>
          ) : (
            <Pressable accessibilityRole="button" onPress={() => setRevealed(true)} style={styles.mic}>
              <SymbolView name={{ ios: 'mic.fill', android: 'mic', web: 'mic' }} tintColor={colors.white} size={22} />
              <Text style={styles.micText}>Söyle ve doğruyu gör</Text>
            </Pressable>
          )}
          <Button label="Listeye dön" variant="secondary" onPress={() => setMode('list')} />
        </View>
      ) : (
        <Card style={{ alignItems: 'center', gap: 8 }}>
          <Text style={styles.done}>Hepsi tamam!</Text>
          <Muted>Bugünkü hata kartlarını bitirdin. Yeni hatalar konuştukça eklenecek.</Muted>
          <Button label="Listeye dön" variant="secondary" onPress={() => setMode('list')} style={{ alignSelf: 'stretch' }} />
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  said: { flex: 1, fontFamily: fonts.body, fontSize: 15, color: '#B42318', textDecorationLine: 'line-through' },
  better: { flex: 1, fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  meta: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: colors.divider, paddingTop: 8 },
  metaText: { fontFamily: fonts.medium, fontSize: 12, color: colors.blue },
  flash: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: 22, gap: 12, minHeight: 200 },
  flashLabel: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1, color: colors.muted },
  flashSaid: { fontFamily: fonts.heading, fontSize: 22, color: colors.text },
  answer: { borderTopWidth: 1, borderTopColor: colors.divider, paddingTop: 12, gap: 6 },
  flashBetter: { fontFamily: fonts.bold, fontSize: 18, color: colors.successText },
  flashWhy: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, lineHeight: 19 },
  mic: { flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', minHeight: 56, borderRadius: radius.md, backgroundColor: colors.blue },
  micText: { fontFamily: fonts.bold, fontSize: 15, color: colors.white },
  done: { fontFamily: fonts.heading, fontSize: 22, color: colors.text },
});
