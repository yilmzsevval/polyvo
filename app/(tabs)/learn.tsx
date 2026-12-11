import { useState } from 'react';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { Screen } from '@/components/Screen';
import { Button, Card, Muted, Tag, Title } from '@/components/ui';
import { GoalRing } from '@/components/GoalRing';
import { currentUnit, levels, user, weeklyQuest } from '@/data/mock';
import { colors, fonts, radius } from '@/theme';

export default function Learn() {
  const remaining = user.dailyGoalMin - user.todayMin;
  const [questDone, setQuestDone] = useState(false);
  return (
    <Screen>
      <View>
        <Muted>Günaydın, {user.name}</Muted>
        <Title style={{ marginTop: 2 }}>Bugünkü hedefin</Title>
      </View>

      <Card style={styles.goal}>
        <GoalRing value={user.todayMin} max={user.dailyGoalMin} />
        <View style={{ flex: 1 }}>
          <Text style={styles.goalTitle}>{user.dailyGoalMin} dakikanın {user.todayMin}'sı tamam</Text>
          <Muted style={{ marginTop: 2 }}>{remaining} dakika daha, seri {user.streakDays + 1} güne çıksın.</Muted>
          <View style={styles.tags}>
            <Tag label="+60 XP bugün" />
            <Tag label="14 yeni kelime" tone="green" />
          </View>
        </View>
      </Card>

      <View style={styles.unit}>
        <View style={styles.unitTop}>
          <Text style={styles.unitLevel}>SEVİYE {currentUnit.level} · TEMEL</Text>
          <Text style={styles.unitBadge}>Ders {currentUnit.lesson} / {currentUnit.lessons}</Text>
        </View>
        <Text style={styles.unitTitle}>{currentUnit.title}</Text>
        <View style={styles.barTrack}>
          <View style={[styles.barFill, { width: `${((currentUnit.lesson - 1) / currentUnit.lessons) * 100}%` }]} />
        </View>
        <Button label="Derse devam et" variant="inverse" style={{ marginTop: 4 }} />
      </View>

      <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/conversation', params: { id: 'cafe' } })} style={({ pressed }) => [styles.task, pressed && { opacity: 0.85 }]}>
        <View style={styles.taskIcon}>
          <SymbolView name={{ ios: 'mic.fill', android: 'mic', web: 'mic' }} tintColor={colors.blue} size={22} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.taskTitle}>Konuşma görevi: Kafede sipariş</Text>
          <Muted>Yapay zekâ partnerinle 3 dakika · +40 XP</Muted>
        </View>
        <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} tintColor={colors.muted} size={16} />
      </Pressable>

      <Card style={{ gap: 8 }}>
        <View style={styles.questHead}>
          <Text style={styles.questKicker}>HAFTALIK GERÇEK DÜNYA GÖREVİ</Text>
          <Muted style={{ fontSize: 12 }}>{weeklyQuest.daysLeft} gün kaldı</Muted>
        </View>
        <Text style={styles.taskTitle}>{weeklyQuest.title}</Text>
        <Muted>{weeklyQuest.body}</Muted>
        <Button
          label={questDone ? `Tamamlandı · +${weeklyQuest.xp} XP` : 'Yaptım, anlatayım'}
          variant={questDone ? 'secondary' : 'primary'}
          onPress={() => setQuestDone(true)}
        />
      </Card>

      <View style={styles.sectionHead}>
        <Text style={styles.sectionTitle}>Seviye yolun</Text>
        <Muted>CEFR A1–C2</Muted>
      </View>
      <Card style={{ paddingVertical: 6 }}>
        {levels.map((lv, i) => (
          <View key={lv.code} style={[styles.levelRow, i < levels.length - 1 && styles.divider, lv.status === 'locked' && { opacity: 0.55 }]}>
            <View style={[styles.levelDot, dotStyle[lv.status]]}>
              <Text style={[styles.levelCode, { color: lv.status === 'locked' ? colors.muted : colors.white }]}>{lv.code}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.levelName}>{lv.name}</Text>
              <Muted style={{ fontSize: 12 }}>
                {lv.status === 'done' ? 'Tamamlandı' : lv.status === 'current' ? 'Şu an buradasın' : 'Kilitli'}
              </Muted>
            </View>
            {lv.progress ? <Muted style={{ fontFamily: fonts.semibold, fontSize: 12 }}>{lv.progress}</Muted> : null}
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const dotStyle = {
  done: { backgroundColor: colors.success },
  current: { backgroundColor: colors.blue, borderWidth: 4, borderColor: colors.blueSoft },
  locked: { backgroundColor: colors.divider },
};

const styles = StyleSheet.create({
  goal: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  goalTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  tags: { flexDirection: 'row', gap: 6, marginTop: 8, flexWrap: 'wrap' },
  unit: { backgroundColor: colors.blue, borderRadius: radius.lg, padding: 18, gap: 10 },
  unitTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  unitLevel: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1, color: colors.white },
  unitBadge: { fontFamily: fonts.semibold, fontSize: 12, color: colors.white, backgroundColor: 'rgba(255,255,255,0.18)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: 'hidden' },
  unitTitle: { fontFamily: fonts.heading, fontSize: 21, color: colors.white },
  barTrack: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.25)' },
  barFill: { height: 6, borderRadius: 3, backgroundColor: colors.white },
  task: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: 14 },
  taskIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' },
  taskTitle: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  questHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  questKicker: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1, color: colors.blue },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 4 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  levelRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  levelDot: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  levelCode: { fontFamily: fonts.bold, fontSize: 13 },
  levelName: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
});
