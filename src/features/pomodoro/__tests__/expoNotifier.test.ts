import * as Notifications from 'expo-notifications';

import { expoNotifier } from '../expoNotifier';

jest.mock('expo-notifications', () => ({
  SchedulableTriggerInputTypes: { DATE: 'date' },
  AndroidImportance: { HIGH: 4 },
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  cancelAllScheduledNotificationsAsync: jest.fn(),
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
}));

const mocked = jest.mocked(Notifications);
const perm = (granted: boolean, canAskAgain = true) => ({ granted, canAskAgain }) as never;

beforeEach(() => {
  jest.clearAllMocks();
  mocked.scheduleNotificationAsync.mockResolvedValue('id');
  mocked.cancelAllScheduledNotificationsAsync.mockResolvedValue();
});

describe('expoNotifier.scheduleEnd', () => {
  it('izin varsa bitiş anına kanal ile bildirim kurar', async () => {
    mocked.getPermissionsAsync.mockResolvedValue(perm(true));
    expect(await expoNotifier.scheduleEnd(1_800_000_000_000, 'work')).toBe(true);
    expect(mocked.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        content: expect.objectContaining({ title: 'Çalışma bitti' }),
        trigger: { type: 'date', date: 1_800_000_000_000, channelId: 'pomodoro' },
      }),
    );
  });

  it('izin yoksa ister; verilirse kurar', async () => {
    mocked.getPermissionsAsync.mockResolvedValue(perm(false));
    mocked.requestPermissionsAsync.mockResolvedValue(perm(true));
    expect(await expoNotifier.scheduleEnd(1, 'break')).toBe(true);
    expect(mocked.requestPermissionsAsync).toHaveBeenCalled();
  });

  it('izin reddedilirse sessizce false döner, bildirim kurulmaz, fırlatmaz', async () => {
    mocked.getPermissionsAsync.mockResolvedValue(perm(false));
    mocked.requestPermissionsAsync.mockResolvedValue(perm(false));
    expect(await expoNotifier.scheduleEnd(1, 'work')).toBe(false);
    mocked.getPermissionsAsync.mockResolvedValue(perm(false, false)); // bir daha sorulamaz
    expect(await expoNotifier.scheduleEnd(1, 'work')).toBe(false);
    expect(mocked.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('paket hata fırlatırsa false döner (sayaç kilitlenmez)', async () => {
    mocked.getPermissionsAsync.mockRejectedValue(new Error('native yok'));
    await expect(expoNotifier.scheduleEnd(1, 'work')).resolves.toBe(false);
    await expect(expoNotifier.cancelAll()).resolves.toBeUndefined();
    mocked.cancelAllScheduledNotificationsAsync.mockRejectedValue(new Error('x'));
    await expect(expoNotifier.cancelAll()).resolves.toBeUndefined();
  });
});
