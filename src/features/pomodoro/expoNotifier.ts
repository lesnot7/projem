import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import type { Phase } from '@/core/pomodoro';
import type { Notifier } from './notifier';

const CHANNEL_ID = 'pomodoro';

const TEXT: Record<Phase, { title: string; body: string }> = {
  work: { title: 'Çalışma bitti', body: 'Güzel iş! Kısa bir mola vermeye ne dersin?' },
  break: { title: 'Mola bitti', body: 'Yeni bir çalışma oturumuna hazır mısın?' },
};

/** Uygulama açıkken de bildirimi göster; Android'de kanal oluştur. Bir kez, açılışta çağrılır. */
export async function configureNotifications(): Promise<void> {
  Notifications.setNotificationHandler({
    handleNotification: () =>
      Promise.resolve({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Pomodoro',
      importance: AndroidImportance.HIGH,
    });
  }
}

async function hasPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/** Expo yerel bildirim uygulaması. İzin reddi veya herhangi bir hata sessizce `false` döner. */
export const expoNotifier: Notifier = {
  async scheduleEnd(atMs, phase) {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
      if (!(await hasPermission())) return false;
      await Notifications.scheduleNotificationAsync({
        content: TEXT[phase],
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: atMs, channelId: CHANNEL_ID },
      });
      return true;
    } catch {
      return false;
    }
  },
  async cancelAll() {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
    } catch {
      // bildirim iptali başarısızsa sayaç yine de çalışmalı
    }
  },
};
