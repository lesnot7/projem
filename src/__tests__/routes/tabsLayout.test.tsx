import { render } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { isBackupBusy, setBackupBusy } from '@/features/backup/backupBusy';
import TabsLayout from '../../../app/(tabs)/_layout';

interface ScreenProps {
  name: string;
  options: { title: string };
}
const mockCaptured: { listeners?: { tabPress: (e: { preventDefault(): void }) => void }; screens: ScreenProps[] } = {
  screens: [],
};

jest.mock('expo-router', () => {
  const Tabs = ({ screenListeners, children }: { screenListeners: never; children: ReactNode }) => {
    mockCaptured.listeners = screenListeners;
    return children;
  };
  const Screen = (props: ScreenProps) => {
    mockCaptured.screens.push(props);
    return null;
  };
  Tabs.Screen = Screen;
  return { Tabs };
});

beforeEach(() => {
  mockCaptured.screens = [];
  setBackupBusy(false);
});

describe('(tabs) yerleşimi', () => {
  it('sekmeler Dersler | Pomodoro | Ayarlar sırasındadır', async () => {
    await render(<TabsLayout />);
    expect(mockCaptured.screens.map((s) => [s.name, s.options.title])).toEqual([
      ['index', 'Dersler'],
      ['pomodoro', 'Pomodoro'],
      ['settings', 'Ayarlar'],
    ]);
  });

  it('yedekleme sürerken sekme değişimini engeller', async () => {
    await render(<TabsLayout />);
    const event = { preventDefault: jest.fn() };
    setBackupBusy(true);
    expect(isBackupBusy()).toBe(true);
    mockCaptured.listeners!.tabPress(event);
    expect(event.preventDefault).toHaveBeenCalledTimes(1);
  });

  it('yedekleme yokken sekme değişimine izin verir', async () => {
    await render(<TabsLayout />);
    const event = { preventDefault: jest.fn() };
    mockCaptured.listeners!.tabPress(event);
    expect(event.preventDefault).not.toHaveBeenCalled();
  });
});
