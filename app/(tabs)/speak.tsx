import { useState } from 'react';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SymbolView, SymbolViewProps } from 'expo-symbols';
import { Screen } from '@/components/Screen';
import { Card, Muted, Title } from '@/components/ui';
import { journal, mistakes, scenarios } from '@/data/mock';
import { colors, fonts, radius } from '@/theme';

// Speaking hub: the features that set Polyvo apart.
export default function SpeakHub() {
  const [custom, setCustom] = useState('');
  const last = journal[journal.length - 1];
  const dueMistakes = mistakes.length;

  const startCustom = () => {
    const text = custom.trim();
    if (!text) return;
    router.push({ pathname: '/conversation', params: { custom: text } });
    setCustom('');
  };

  return (
    <Screen>
      <Title>Konuş</Title>
      <Muted>Mia ile gerçek hayattaki durumlarını prova et. Hataların otomatik olarak hata defterine düşer.</Muted>

      <Card style={{ gap: 10 }}>
        <Text style={styles.cardTitle}>Kendi senaryonu yaz</Text>
        <Muted>Yakında yaşayacağın bir durumu yaz, Mia onu seninle canlandırsın.</Muted>
        <View style={styles.inputRow}>
          <TextInput
            value={custom}
            onChangeText={setCustom}
            placeholder="Örn: Yarın ev sahibimle kira konuşacağım"
            placeholderTextColor={colors.muted}
            style={styles.input}
            returnKeyType="go"
            onSubmitEditing={startCustom}
            accessibilityLabel="Senaryonu yaz"
          />
          <Pressable accessibilityRole="button" accessibilityLabel="Senaryoyu başlat" onPress={startCustom} style={[styles.go, !custom.trim() && { opacity: 0.5 }]}>
            <SymbolView name={{ ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' }} tintColor={colors.white} size={18} />
          </Pressable>
        </View>
      </Card>

      <View style={styles.grid}>
        <Tile
          icon={{ ios: 'waveform', android: 'graphic_eq', web: 'graphic_eq' }}
          title="Sesli günlük"
          sub={`${last.day}. gün · telaffuz ${last.pron}`}
          onPress={() => router.push('/journal')}
        />
        <Tile
          icon={{ ios: 'book.closed.fill', android: 'menu_book', web: 'menu_book' }}
          title="Hata defteri"
          sub={`${dueMistakes} hata tekrar bekliyor`}
          onPress={() => router.push('/mistakes')}
        />
      </View>
      <View style={styles.grid}>
        <Tile
          icon={{ ios: 'camera.fill', android: 'photo_camera', web: 'photo_camera' }}
          title="Kelime avı"
          sub="Etrafını çek, İngilizcesini öğren"
          onPress={() => router.push('/word-hunt')}
        />
        <Tile
          icon={{ ios: 'person.wave.2.fill', android: 'record_voice_over', web: 'record_voice_over' }}
          title="Gölge konuşma"
          sub="Mia'yı taklit et, aksanını seç"
          onPress={() => router.push('/shadowing')}
        />
      </View>

      <Text style={styles.section}>Senaryolar</Text>
      {scenarios.map((s) => (
        <Pressable
          key={s.id}
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/conversation', params: { id: s.id } })}
          style={({ pressed }) => [styles.row, pressed && { opacity: 0.85 }]}>
          <View style={styles.rowIcon}>
            <SymbolView name={s.icon as SymbolViewProps['name']} tintColor={colors.blue} size={20} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>{s.title}</Text>
            <Muted style={{ fontSize: 12 }}>{s.level} · {s.minutes} dakika</Muted>
          </View>
          <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} tintColor={colors.muted} size={16} />
        </Pressable>
      ))}
    </Screen>
  );
}

function Tile({ icon, title, sub, onPress }: { icon: SymbolViewProps['name']; title: string; sub: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.tile, pressed && { opacity: 0.85 }]}>
      <SymbolView name={icon} tintColor={colors.white} size={22} />
      <Text style={styles.tileTitle}>{title}</Text>
      <Text style={styles.tileSub}>{sub}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cardTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  inputRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: { flex: 1, minHeight: 46, borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, paddingHorizontal: 12, fontFamily: fonts.body, fontSize: 14, color: colors.text, backgroundColor: colors.bg },
  go: { width: 46, height: 46, borderRadius: radius.sm, backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', gap: 10 },
  tile: { flex: 1, backgroundColor: colors.blue, borderRadius: radius.lg, padding: 16, gap: 6, minHeight: 112 },
  tileTitle: { fontFamily: fonts.bold, fontSize: 15, color: colors.white, marginTop: 4 },
  tileSub: { fontFamily: fonts.body, fontSize: 12, color: '#DCE7FA' },
  section: { fontFamily: fonts.bold, fontSize: 16, color: colors.text, marginTop: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12 },
  rowIcon: { width: 40, height: 40, borderRadius: 10, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
});
