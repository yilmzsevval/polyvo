import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { Screen } from '@/components/Screen';
import { Card, Muted, Title } from '@/components/ui';
import { huntResult } from '@/data/mock';
import { colors, fonts, radius } from '@/theme';

// Word hunt: photograph your surroundings, learn the English for what's in it.
// Mocked: the real version uses expo-camera and an image-understanding model.
export default function WordHunt() {
  const [shot, setShot] = useState(false);
  const [saved, setSaved] = useState<Record<string, boolean>>({});

  return (
    <Screen back="Kelime avı">
      <Title>Etrafındaki İngilizce</Title>
      <Muted>Odanın, mutfağın ya da sokağın fotoğrafını çek. İçindeki nesnelerin İngilizcesini öğren, kendi kelime listene ekle.</Muted>

      <Pressable accessibilityRole="button" accessibilityLabel="Fotoğraf çek" onPress={() => setShot(true)} style={[styles.camera, shot && styles.cameraShot]}>
        <SymbolView name={{ ios: shot ? 'checkmark.circle.fill' : 'camera.fill', android: shot ? 'check_circle' : 'photo_camera', web: shot ? 'check_circle' : 'photo_camera' }} tintColor={shot ? colors.successText : colors.blue} size={36} />
        <Text style={styles.camText}>{shot ? '3 nesne bulundu' : 'Fotoğraf çekmek için dokun'}</Text>
      </Pressable>

      {shot
        ? huntResult.map((w) => (
            <Card key={w.en} style={{ gap: 6 }}>
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.en}>{w.en} <Text style={styles.ipa}>{w.ipa}</Text></Text>
                  <Muted>{w.tr}</Muted>
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel={`${w.en} kelimesini dinle`} style={styles.iconBtn}>
                  <SymbolView name={{ ios: 'speaker.wave.2.fill', android: 'volume_up', web: 'volume_up' }} tintColor={colors.blue} size={18} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${w.en} kelimesini listeye ekle`}
                  onPress={() => setSaved({ ...saved, [w.en]: true })}
                  style={[styles.iconBtn, saved[w.en] && { backgroundColor: colors.successSoft }]}>
                  <SymbolView
                    name={saved[w.en] ? { ios: 'checkmark', android: 'check', web: 'check' } : { ios: 'plus', android: 'add', web: 'add' }}
                    tintColor={saved[w.en] ? colors.successText : colors.blue}
                    size={18}
                  />
                </Pressable>
              </View>
              <Text style={styles.example}>"{w.example}"</Text>
            </Card>
          ))
        : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  camera: { height: 200, borderRadius: radius.lg, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.blue, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center', gap: 10 },
  cameraShot: { borderStyle: 'solid', borderColor: colors.successText, backgroundColor: colors.successSoft, height: 120 },
  camText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  en: { fontFamily: fonts.heading, fontSize: 20, color: colors.text },
  ipa: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
  iconBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' },
  example: { fontFamily: fonts.body, fontSize: 14, fontStyle: 'italic', color: colors.text, lineHeight: 20 },
});
