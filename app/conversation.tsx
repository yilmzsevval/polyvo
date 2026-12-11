import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { Screen } from '@/components/Screen';
import { Muted, Toggle } from '@/components/ui';
import { cafeScript, scenarios } from '@/data/mock';
import { colors, fonts, radius } from '@/theme';

// Speaking practice. For now a scripted demo; next step: speech-to-text, Claude as partner, text-to-speech.
export default function Conversation() {
  const { id, custom } = useLocalSearchParams<{ id?: string; custom?: string }>();
  const scenario = scenarios.find((x) => x.id === id);
  const title = custom ? custom : scenario ? scenario.title : 'Kafede sipariş';
  const [step, setStep] = useState(0);
  const [listening, setListening] = useState(false);
  const [showTr, setShowTr] = useState(false);
  // Calm mode: no corrections during the talk, only encouragement. Mistakes still go to the notebook quietly.
  const [calm, setCalm] = useState(false);

  const done = step >= 2;
  const shown = cafeScript.slice(0, 1 + step * 2);
  const progress = done ? 1 : step === 1 ? 0.55 : 0.15;

  const onMic = () => {
    if (done) {
      setStep(0);
      setListening(false);
    } else if (listening) {
      setListening(false);
      setStep(step + 1);
    } else {
      setListening(true);
    }
  };

  return (
    <Screen back={title}>
      <View style={styles.head}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>Mia</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>Mia · konuşma partnerin</Text>
          <Muted style={{ fontSize: 12 }}>{custom ? 'Senin senaryon' : `Görev · ${scenario?.level ?? 'A2'}`}</Muted>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Türkçe çeviriyi göster"
          accessibilityState={{ selected: showTr }}
          onPress={() => setShowTr(!showTr)}
          style={[styles.trBtn, showTr && styles.trBtnOn]}>
          <Text style={[styles.trText, showTr && { color: colors.white }]}>TR</Text>
        </Pressable>
      </View>

      <View style={styles.calm}>
        <View style={{ flex: 1 }}>
          <Text style={styles.calmTitle}>Kaygısız mod</Text>
          <Muted style={{ fontSize: 12 }}>{calm ? 'Düzeltme yok, sadece konuş. Hatalar sessizce deftere gider.' : 'Konuşurken çekiniyorsan aç.'}</Muted>
        </View>
        <Toggle label="Kaygısız mod" value={calm} onChange={setCalm} />
      </View>

      <View style={styles.track}>
        <View style={[styles.fill, { width: `${progress * 100}%` }]} />
      </View>

      {shown.map((m, i) => (
        <View key={i} style={{ alignItems: m.who === 'me' ? 'flex-end' : 'flex-start' }}>
          <View style={[styles.bubble, m.who === 'me' ? styles.me : styles.ai]}>
            <Text style={[styles.bubbleText, m.who === 'me' && { color: colors.white }]}>{m.text}</Text>
          </View>
          {showTr && m.tr ? <Muted style={styles.tr}>{m.tr}</Muted> : null}
          {m.tip && calm ? (
            <View style={[styles.tip, { backgroundColor: colors.blueSoft }]}>
              <Text style={[styles.tipText, { color: colors.blue }]}>Cesaret +1 · Harika gidiyorsun!</Text>
            </View>
          ) : m.tip ? (
            <View style={styles.tip}>
              <SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} tintColor={colors.successText} size={13} />
              <Text style={styles.tipText}>{m.tip}</Text>
            </View>
          ) : null}
        </View>
      ))}

      <View style={styles.micArea}>
        {listening ? (
          <View style={styles.wave} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {[10, 18, 26, 14, 22, 28, 16, 24, 12, 20, 26, 10].map((h, i) => (
              <View key={i} style={[styles.waveBar, { height: h }]} />
            ))}
          </View>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={listening ? 'Konuşmayı bitir' : 'Konuşmak için dokun'}
          onPress={onMic}
          style={[styles.mic, { backgroundColor: listening ? colors.navy : done ? colors.success : colors.blue }, listening && styles.micRing]}>
          <SymbolView name={{ ios: 'mic.fill', android: 'mic', web: 'mic' }} tintColor={colors.white} size={30} />
        </Pressable>
        <Muted>
          {done ? 'Görev tamamlandı: +40 XP. Tekrar için dokun' : listening ? 'Dinliyorum… bitirmek için dokun' : 'Cevap vermek için dokun ve konuş'}
        </Muted>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Score label="Telaffuz" value={step === 0 ? '–' : step === 1 ? '78' : '91'} />
          <Score label="Akıcılık" value={step === 0 ? '–' : step === 1 ? '70' : '88'} />
        </View>
      </View>
    </Screen>
  );
}

function Score({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.score}>
      <Muted style={{ fontSize: 12 }}>{label} </Muted>
      <Text style={styles.scoreVal}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  calm: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 10 },
  calmTitle: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fonts.bold, color: colors.blue },
  name: { fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  trBtn: { minWidth: 44, minHeight: 36, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  trBtnOn: { backgroundColor: colors.blue, borderColor: colors.blue },
  trText: { fontFamily: fonts.bold, fontSize: 13, color: colors.muted },
  track: { height: 4, borderRadius: 2, backgroundColor: colors.border },
  fill: { height: 4, borderRadius: 2, backgroundColor: colors.blue },
  bubble: { maxWidth: 280, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18 },
  ai: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderBottomLeftRadius: 4 },
  me: { backgroundColor: colors.blue, borderBottomRightRadius: 4 },
  bubbleText: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, color: colors.text },
  tr: { fontSize: 12, marginTop: 4, maxWidth: 280 },
  tip: { flexDirection: 'row', gap: 6, alignItems: 'flex-start', backgroundColor: colors.successSoft, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7, marginTop: 6, maxWidth: 280 },
  tipText: { flex: 1, fontFamily: fonts.medium, fontSize: 12, lineHeight: 17, color: colors.successText },
  micArea: { alignItems: 'center', gap: 10, paddingTop: 6 },
  wave: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 28 },
  waveBar: { width: 4, borderRadius: 2, backgroundColor: colors.blue },
  mic: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center' },
  micRing: { borderWidth: 8, borderColor: colors.blueRing },
  score: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  scoreVal: { fontFamily: fonts.bold, fontSize: 12, color: colors.text },
});
