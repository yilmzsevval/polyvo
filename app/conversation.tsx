import { useEffect, useRef, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import * as Speech from 'expo-speech';
import { speechRecognition, useSpeechEvent } from '@/lib/speech';
import { Screen } from '@/components/Screen';
import { Muted, Toggle } from '@/components/ui';
import { cafeScript, scenarios, user } from '@/data/mock';
import { askMia, MiaCorrection, MiaDailyLimitError, MiaMessage } from '@/lib/mia';
import { useSession } from '@/lib/session';
import { isBackendConfigured } from '@/lib/supabase';
import { colors, fonts, radius } from '@/theme';

type Line = { who: 'ai' | 'me'; text: string; tr?: string; corrections?: MiaCorrection[] };

// Speaking practice with Mia.
// Live mode (backend configured + signed in): speech-to-text -> Mia (Claude, server-side) -> text-to-speech.
// Demo mode: the scripted café conversation, so the app works without any setup.
export default function Conversation() {
  const { id, custom } = useLocalSearchParams<{ id?: string; custom?: string }>();
  const scenario = scenarios.find((x) => x.id === id);
  const title = custom ? custom : scenario ? scenario.title : 'Kafede sipariş';
  const { session } = useSession();
  const live = isBackendConfigured && !!session;

  const [lines, setLines] = useState<Line[]>([]);
  const [step, setStep] = useState(0); // demo only
  const [listening, setListening] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [finished, setFinished] = useState(false);
  const [showTr, setShowTr] = useState(false);
  // Calm mode: no corrections shown during the talk, only encouragement. Mistakes still go to the notebook.
  const [calm, setCalm] = useState(false);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const transcript = useRef('');

  // ---- Live mode --------------------------------------------------------------
  const send = async (text: string, history: Line[]) => {
    const next = text ? [...history, { who: 'me' as const, text }] : history;
    setLines(next);
    setThinking(true);
    setError(null);
    try {
      const msgs: MiaMessage[] = next.map((l) => ({ role: l.who === 'me' ? 'user' : 'assistant', content: l.text }));
      const turn = await askMia({ scenario: title, isCustom: !!custom, level: user.level, calm, history: msgs });
      const withCorrections = next.map((l, i) => (i === next.length - 1 && l.who === 'me' ? { ...l, corrections: turn.corrections } : l));
      setLines([...withCorrections, { who: 'ai', text: turn.reply, tr: turn.translation }]);
      setFinished(turn.finished);
      Speech.speak(turn.reply, { language: 'en-US', rate: user.level <= 'A2' ? 0.85 : 1 });
    } catch (e) {
      if (e instanceof MiaDailyLimitError) {
        setError(
          e.plan === 'pro'
            ? `Bugünkü ${e.limitMinutes} dakikalık Mia süren doldu. Yarın yeniden konuşabilirsin.`
            : `Bugünkü ${e.limitMinutes} dakikalık Mia süren doldu. Yarın devam edebilir ya da daha fazla süre için planını yükseltebilirsin.`,
        );
      } else {
        setError('Mia şu an cevap veremedi. Tekrar dene.');
      }
    } finally {
      setThinking(false);
    }
  };

  useEffect(() => {
    if (live) send('', []);
    else setLines([cafeScript[0]]);
    return () => {
      Speech.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live]);

  useSpeechEvent('result', (e) => {
    transcript.current = e.results[0]?.transcript ?? '';
  });
  useSpeechEvent('end', () => {
    setListening(false);
    const said = transcript.current.trim();
    transcript.current = '';
    if (live && said) send(said, lines);
  });
  useSpeechEvent('error', () => {
    setListening(false);
    setError('Sesini duyamadım. Mikrofon iznini kontrol et ya da yazarak cevap ver.');
  });

  const onMicLive = async () => {
    if (!speechRecognition) {
      setError('Sesli tanıma bu sürümde yok (Expo Go). Yazarak cevap ver ya da geliştirme sürümünü kullan.');
      return;
    }
    if (listening) {
      speechRecognition.stop();
      return;
    }
    Speech.stop();
    const perm = await speechRecognition.requestPermissionsAsync();
    if (!perm.granted) {
      setError('Mikrofon izni gerekli. Yazarak da cevap verebilirsin.');
      return;
    }
    transcript.current = '';
    setListening(true);
    speechRecognition.start({ lang: 'en-US', interimResults: true, continuous: false });
  };

  // ---- Demo mode --------------------------------------------------------------
  const onMicDemo = () => {
    if (step >= 2) {
      setStep(0);
      setListening(false);
      setLines([cafeScript[0]]);
    } else if (listening) {
      setListening(false);
      const s = step + 1;
      setStep(s);
      setLines(cafeScript.slice(0, 1 + s * 2).map((l) => ({ ...l, corrections: l.tip ? [{ said: l.text, better: l.tip, why: '' }] : undefined })));
    } else {
      setListening(true);
    }
  };

  const done = live ? finished : step >= 2;
  const userTurns = lines.filter((l) => l.who === 'me').length;
  const progress = done ? 1 : Math.min(0.9, 0.15 + userTurns * 0.2);

  return (
    <Screen back={title}>
      <View style={styles.head}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>Mia</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>Mia · konuşma partnerin</Text>
          <Muted style={{ fontSize: 12 }}>{live ? (custom ? 'Senin senaryon' : `Görev · ${scenario?.level ?? user.level}`) : 'Demo konuşma'}</Muted>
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

      {lines.map((m, i) => (
        <View key={i} style={{ alignItems: m.who === 'me' ? 'flex-end' : 'flex-start' }}>
          <View style={[styles.bubble, m.who === 'me' ? styles.me : styles.ai]}>
            <Text style={[styles.bubbleText, m.who === 'me' && { color: colors.white }]}>{m.text}</Text>
          </View>
          {showTr && m.tr ? <Muted style={styles.tr}>{m.tr}</Muted> : null}
          {m.who === 'me' && calm ? (
            <View style={[styles.tip, { backgroundColor: colors.blueSoft }]}>
              <Text style={[styles.tipText, { color: colors.blue }]}>Cesaret +1 · Harika gidiyorsun!</Text>
            </View>
          ) : null}
          {m.who === 'me' && !calm && m.corrections?.length
            ? m.corrections.map((c, k) => (
                <View key={k} style={styles.tip}>
                  <SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} tintColor={colors.successText} size={13} />
                  <Text style={styles.tipText}>
                    {c.better}
                    {c.why ? `\n${c.why}` : ''}
                  </Text>
                </View>
              ))
            : null}
        </View>
      ))}

      {thinking ? (
        <View style={styles.thinking}>
          <ActivityIndicator color={colors.blue} />
          <Muted>Mia düşünüyor…</Muted>
        </View>
      ) : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}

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
          disabled={thinking}
          onPress={live ? onMicLive : onMicDemo}
          style={[styles.mic, { backgroundColor: listening ? colors.navy : done ? colors.success : colors.blue }, listening && styles.micRing, thinking && { opacity: 0.5 }]}>
          <SymbolView name={{ ios: 'mic.fill', android: 'mic', web: 'mic' }} tintColor={colors.white} size={30} />
        </Pressable>
        <Muted>
          {done ? 'Görev tamamlandı: +40 XP' : listening ? 'Dinliyorum… bitirmek için dokun' : 'Cevap vermek için dokun ve konuş'}
        </Muted>
        {live ? (
          <View style={styles.typeRow}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="ya da yaz…"
              placeholderTextColor={colors.muted}
              style={styles.typeInput}
              onSubmitEditing={() => {
                if (draft.trim()) send(draft.trim(), lines);
                setDraft('');
              }}
              returnKeyType="send"
              editable={!thinking}
              accessibilityLabel="Cevabını yaz"
            />
          </View>
        ) : null}
        {Platform.OS === 'web' && live ? <Muted style={{ fontSize: 12 }}>Web'de sesli tanıma tarayıcıya bağlıdır.</Muted> : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fonts.bold, color: colors.blue },
  name: { fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  trBtn: { minWidth: 44, minHeight: 36, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  trBtnOn: { backgroundColor: colors.blue, borderColor: colors.blue },
  trText: { fontFamily: fonts.bold, fontSize: 13, color: colors.muted },
  calm: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 10 },
  calmTitle: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
  track: { height: 4, borderRadius: 2, backgroundColor: colors.border },
  fill: { height: 4, borderRadius: 2, backgroundColor: colors.blue },
  bubble: { maxWidth: 280, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18 },
  ai: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderBottomLeftRadius: 4 },
  me: { backgroundColor: colors.blue, borderBottomRightRadius: 4 },
  bubbleText: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, color: colors.text },
  tr: { fontSize: 12, marginTop: 4, maxWidth: 280 },
  tip: { flexDirection: 'row', gap: 6, alignItems: 'flex-start', backgroundColor: colors.successSoft, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7, marginTop: 6, maxWidth: 280 },
  tipText: { flex: 1, fontFamily: fonts.medium, fontSize: 12, lineHeight: 17, color: colors.successText },
  thinking: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  error: { fontFamily: fonts.medium, fontSize: 13, color: '#B42318' },
  micArea: { alignItems: 'center', gap: 10, paddingTop: 6 },
  wave: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 28 },
  waveBar: { width: 4, borderRadius: 2, backgroundColor: colors.blue },
  mic: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center' },
  micRing: { borderWidth: 8, borderColor: colors.blueRing },
  typeRow: { alignSelf: 'stretch' },
  typeInput: { minHeight: 44, borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, paddingHorizontal: 12, fontFamily: fonts.body, fontSize: 14, color: colors.text, backgroundColor: colors.surface },
});
