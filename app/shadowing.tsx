import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { Screen } from '@/components/Screen';
import { Button, Muted, Title } from '@/components/ui';
import { Accent, accents, shadowLines } from '@/data/mock';
import { colors, fonts, radius } from '@/theme';

// Shadowing: listen to Mia in the accent you choose, repeat right after her,
// get rhythm and intonation scores. Audio is mocked for now.
export default function Shadowing() {
  const [accent, setAccent] = useState<Accent>('us');
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<'listen' | 'repeat' | 'score'>('listen');

  const line = shadowLines[i % shadowLines.length];
  const score = { rhythm: [82, 74, 88][i % 3], tone: [76, 81, 85][i % 3] };

  return (
    <Screen back="Gölge konuşma">
      <Title>Duy, taklit et</Title>
      <Muted>Mia cümleyi söylesin, sen hemen ardından aynı ritimle tekrar et. Aksanını sen seç.</Muted>

      <View style={styles.segment} accessibilityRole="tablist">
        {accents.map((a) => (
          <Pressable
            key={a.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: accent === a.id }}
            onPress={() => setAccent(a.id)}
            style={[styles.seg, accent === a.id && styles.segOn]}>
            <Text style={[styles.segText, accent === a.id && { color: colors.navy }]}>{a.label}</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.kicker}>CÜMLE {(i % shadowLines.length) + 1} / {shadowLines.length}</Text>
        <Text style={styles.line}>{line}</Text>
        <View style={styles.wave} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {[8, 16, 24, 12, 20, 28, 14, 22, 10, 18, 26, 12, 20, 9, 16].map((h, k) => (
            <View key={k} style={[styles.bar, { height: h, backgroundColor: phase === 'listen' ? colors.blue : colors.navy }]} />
          ))}
        </View>
      </View>

      {phase === 'score' ? (
        <View style={styles.scores}>
          <ScoreBox label="Ritim" value={score.rhythm} />
          <ScoreBox label="Tonlama" value={score.tone} />
        </View>
      ) : null}

      {phase === 'listen' ? (
        <Action icon={{ ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }} label="Mia'yı dinle" onPress={() => setPhase('repeat')} />
      ) : phase === 'repeat' ? (
        <Action icon={{ ios: 'mic.fill', android: 'mic', web: 'mic' }} label="Şimdi sen söyle" onPress={() => setPhase('score')} dark />
      ) : (
        <Button label="Sonraki cümle" onPress={() => { setI(i + 1); setPhase('listen'); }} />
      )}
    </Screen>
  );
}

function Action({ icon, label, onPress, dark }: { icon: React.ComponentProps<typeof SymbolView>['name']; label: string; onPress: () => void; dark?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[styles.action, { backgroundColor: dark ? colors.navy : colors.blue }]}>
      <SymbolView name={icon} tintColor={colors.white} size={20} />
      <Text style={styles.actionText}>{label}</Text>
    </Pressable>
  );
}

function ScoreBox({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.scoreBox}>
      <Text style={styles.scoreVal}>{value}</Text>
      <Muted style={{ fontSize: 12 }}>{label}</Muted>
    </View>
  );
}

const styles = StyleSheet.create({
  segment: { flexDirection: 'row', gap: 6, backgroundColor: colors.blueSoft, padding: 4, borderRadius: 12 },
  seg: { flex: 1, minHeight: 38, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: colors.surface },
  segText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.muted },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: 20, gap: 14 },
  kicker: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1, color: colors.muted },
  line: { fontFamily: fonts.heading, fontSize: 22, lineHeight: 28, color: colors.text },
  wave: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 30 },
  bar: { width: 4, borderRadius: 2 },
  scores: { flexDirection: 'row', gap: 10 },
  scoreBox: { flex: 1, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12, alignItems: 'center' },
  scoreVal: { fontFamily: fonts.heading, fontSize: 24, color: colors.blue },
  action: { flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', minHeight: 54, borderRadius: radius.md },
  actionText: { fontFamily: fonts.bold, fontSize: 15, color: colors.white },
});
