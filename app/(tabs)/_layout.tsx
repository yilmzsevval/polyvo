import { Tabs } from 'expo-router';
import { ColorValue } from 'react-native';
import { SymbolView, SymbolViewProps } from 'expo-symbols';
import { colors, fonts } from '@/theme';

type IconName = SymbolViewProps['name'];

const icon = (name: IconName) =>
  function TabIcon({ color }: { color: ColorValue }) {
    return <SymbolView name={name} tintColor={color} size={24} />;
  };

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.blue,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 12 },
      }}>
      <Tabs.Screen name="learn" options={{ title: 'Öğren', tabBarIcon: icon({ ios: 'graduationcap.fill', android: 'school', web: 'school' }) }} />
      <Tabs.Screen name="speak" options={{ title: 'Konuş', tabBarIcon: icon({ ios: 'mic.fill', android: 'mic', web: 'mic' }) }} />
      <Tabs.Screen name="groups" options={{ title: 'Gruplar', tabBarIcon: icon({ ios: 'person.3.fill', android: 'groups', web: 'groups' }) }} />
      <Tabs.Screen name="profile" options={{ title: 'Profil', tabBarIcon: icon({ ios: 'person.crop.circle', android: 'account_circle', web: 'account_circle' }) }} />
    </Tabs>
  );
}
