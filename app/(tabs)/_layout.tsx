import { Tabs } from 'expo-router';

import { isBackupBusy } from '@/features/backup/backupBusy';

export default function TabsLayout() {
  return (
    <Tabs
      screenListeners={{
        // Yedekleme sürerken sekme değişimi engellenir.
        tabPress: (event) => {
          if (isBackupBusy()) event.preventDefault();
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Dersler', tabBarIcon: () => null }} />
      <Tabs.Screen name="pomodoro" options={{ title: 'Pomodoro', tabBarIcon: () => null }} />
      <Tabs.Screen name="settings" options={{ title: 'Ayarlar', tabBarIcon: () => null }} />
    </Tabs>
  );
}
