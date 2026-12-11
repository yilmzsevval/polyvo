import { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SymbolView } from 'expo-symbols';
import { colors, fonts } from '@/theme';
import { user } from '@/data/mock';
import { BackHeader } from '@/components/BackHeader';

export function AppHeader() {
  return (
    <View style={styles.header}>
      <View style={styles.brand}>
        <View style={styles.logo}>
          <SymbolView name={{ ios: 'bubble.left.fill', android: 'chat_bubble', web: 'chat_bubble' }} tintColor={colors.white} size={16} />
        </View>
        <Text style={styles.brandText}>Polyvo</Text>
      </View>
      <View style={styles.right}>
        <View style={styles.streak} accessibilityLabel={`${user.streakDays} günlük seri`}>
          <SymbolView name={{ ios: 'flame.fill', android: 'local_fire_department', web: 'local_fire_department' }} tintColor={colors.streakText} size={14} />
          <Text style={styles.streakText}>{user.streakDays}</Text>
        </View>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{user.name[0]}</Text>
        </View>
      </View>
    </View>
  );
}

export function Screen({ children, scroll = true, back }: { children: ReactNode; scroll?: boolean; back?: string }) {
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {back ? <BackHeader title={back} /> : <AppHeader />}
      {scroll ? (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, { flex: 1 }]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 8, paddingBottom: 10 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logo: { width: 30, height: 30, borderRadius: 9, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' },
  brandText: { fontFamily: fonts.heading, fontSize: 20, color: colors.text, letterSpacing: -0.4 },
  right: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.streakBg, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  streakText: { fontFamily: fonts.bold, fontSize: 13, color: colors.streakText },
  avatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fonts.bold, color: colors.white, fontSize: 14 },
  content: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 28, gap: 14 },
});
