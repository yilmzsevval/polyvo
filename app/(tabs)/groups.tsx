import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { Screen } from '@/components/Screen';
import { Button, Card, Muted, Title } from '@/components/ui';
import { groups, isLevelUnlocked, LevelCode, tandemPartner as tp, user } from '@/data/mock';
import { colors, fonts, radius } from '@/theme';

const TABS: LevelCode[] = ['A1', 'A2', 'B1', 'B2'];

// Groups are organized by level: users join groups at or below their level.
export default function Groups() {
  const [level, setLevel] = useState<LevelCode>(user.level);
  const [joined, setJoined] = useState<Record<string, boolean>>({ g2: true });
  const [matched, setMatched] = useState(false);
  const unlocked = isLevelUnlocked(level, user.level);
  const list = groups.filter((g) => g.level === level);

  return (
    <Screen>
      <Title>Gruplar</Title>
      <Muted>Gruplar seviyeye göre. Kendi seviyendeki gruplara katılırsın, seviye atlayınca yenileri açılır.</Muted>

      <View style={styles.tandem}>
        <Text style={styles.tKicker}>TANDEM PARTNER</Text>
        <View style={styles.row}>
          <View style={styles.tAvatar}>
            <Text style={styles.tAvatarText}>{tp.name[0]}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.tName}>{tp.name} · {tp.country}</Text>
            <Text style={styles.tSub}>Ana dili {tp.native}, {tp.learning} öğreniyor · %{tp.match} uyum</Text>
          </View>
        </View>
        <Text style={styles.tBody}>
          {matched
            ? 'Eşleştiniz! İlk görüşme yarın 20:00. 15 dakika İngilizce, 15 dakika Türkçe konuşacaksınız.'
            : 'Sen ona Türkçe, o sana İngilizce öğretsin. 15 dakika İngilizce, 15 dakika Türkçe sesli görüşme.'}
        </Text>
        <Button label={matched ? 'Görüşme takvimine eklendi' : 'Sarah ile eşleş'} variant="inverse" onPress={() => setMatched(true)} />
      </View>

      <View style={styles.segment} accessibilityRole="tablist">
        {TABS.map((l) => {
          const active = l === level;
          return (
            <Pressable
              key={l}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => setLevel(l)}
              style={[styles.segBtn, active && styles.segActive, !isLevelUnlocked(l, user.level) && { opacity: 0.6 }]}>
              <Text style={[styles.segText, active && { color: colors.navy }]}>{l}</Text>
            </Pressable>
          );
        })}
      </View>

      {!unlocked ? (
        <View style={styles.locked}>
          <SymbolView name={{ ios: 'lock.fill', android: 'lock', web: 'lock' }} tintColor={colors.muted} size={24} />
          <Text style={styles.lockedTitle}>{level} grupları kilitli</Text>
          <Muted>{user.level} seviyesini bitirince bu gruplar açılır.</Muted>
        </View>
      ) : (
        list.map((g) => {
          const isMember = !!joined[g.id];
          return (
            <Card key={g.id} style={{ padding: 14, gap: 10 }}>
              <View style={styles.row}>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{g.level}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{g.name}</Text>
                  <Muted style={{ fontSize: 12 }}>
                    {g.members} üye · {g.countries} ülke
                  </Muted>
                </View>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setJoined({ ...joined, [g.id]: !isMember })}
                  style={[styles.join, isMember ? styles.joined : styles.joinOff]}>
                  <Text style={[styles.joinText, { color: isMember ? colors.successText : colors.white }]}>{isMember ? 'Üyesin' : 'Katıl'}</Text>
                </Pressable>
              </View>
              <View style={styles.next}>
                <SymbolView name={{ ios: 'clock', android: 'schedule', web: 'schedule' }} tintColor={colors.blue} size={14} />
                <Muted style={{ fontSize: 12 }}>{g.next}</Muted>
              </View>
            </Card>
          );
        })
      )}

      <Button label={`+ ${user.level} seviyesinde grup kur`} variant="outline" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  tandem: { backgroundColor: colors.navy, borderRadius: radius.lg, padding: 16, gap: 10 },
  tKicker: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1, color: '#BFD4F7' },
  tAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  tAvatarText: { fontFamily: fonts.bold, fontSize: 16, color: colors.navy },
  tName: { fontFamily: fonts.bold, fontSize: 15, color: colors.white },
  tSub: { fontFamily: fonts.body, fontSize: 12, color: '#DCE7FA' },
  tBody: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: '#DCE7FA' },
  segment: { flexDirection: 'row', gap: 6, backgroundColor: colors.blueSoft, padding: 4, borderRadius: 12 },
  segBtn: { flex: 1, minHeight: 38, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  segActive: { backgroundColor: colors.surface, shadowColor: '#0F1B2D', shadowOpacity: 0.12, shadowRadius: 2, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  segText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.muted },
  locked: { backgroundColor: colors.surface, borderWidth: 1, borderStyle: 'dashed', borderColor: '#B9C8E0', borderRadius: radius.md, padding: 22, alignItems: 'center', gap: 6 },
  lockedTitle: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  badge: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontFamily: fonts.bold, fontSize: 13, color: colors.blue },
  name: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  join: { minHeight: 40, paddingHorizontal: 16, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  joinOff: { backgroundColor: colors.navy },
  joined: { backgroundColor: colors.successSoft },
  joinText: { fontFamily: fonts.bold, fontSize: 14 },
  next: { flexDirection: 'row', alignItems: 'center', gap: 6, borderTopWidth: 1, borderTopColor: colors.divider, paddingTop: 10 },
});
