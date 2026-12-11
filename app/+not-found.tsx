import { Link, Stack } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '@/theme';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Bulunamadı' }} />
      <View style={styles.container}>
        <Text style={styles.title}>Bu sayfa bulunamadı.</Text>
        <Link href="/learn" style={styles.link}>Ana sayfaya dön</Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, backgroundColor: colors.bg },
  title: { fontFamily: fonts.bold, fontSize: 20, color: colors.text },
  link: { marginTop: 15, paddingVertical: 15, fontFamily: fonts.semibold, color: colors.blue },
});
