import { renderHook } from '@testing-library/react-native';

import { useBlockLeavingWhile } from '../useBlockLeavingWhile';

jest.mock('expo-router', () => jest.requireActual('../../courses/testUtils/mockExpoRouter').createExpoRouterMock());
const { __navigation: navigation } = jest.requireMock('expo-router');

beforeEach(() => jest.clearAllMocks());

describe('useBlockLeavingWhile', () => {
  it('pasifken dinleyici kaydetmez', async () => {
    await renderHook(() => useBlockLeavingWhile(false));
    expect(navigation.addListener).not.toHaveBeenCalled();
  });

  it('aktifken çıkışı sessizce engeller (uyarı yok)', async () => {
    await renderHook(() => useBlockLeavingWhile(true));
    expect(navigation.addListener).toHaveBeenCalledWith('beforeRemove', expect.any(Function));
    const event = { preventDefault: jest.fn() };
    navigation.addListener.mock.calls.at(-1)[1](event);
    expect(event.preventDefault).toHaveBeenCalledTimes(1);
  });

  it('aktiflik bitince dinleyiciyi kaldırır', async () => {
    const unsubscribe = jest.fn();
    navigation.addListener.mockReturnValue(unsubscribe);
    const { rerender } = await renderHook(({ on }: { on: boolean }) => useBlockLeavingWhile(on), { initialProps: { on: true } });
    expect(unsubscribe).not.toHaveBeenCalled();
    await rerender({ on: false });
    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });
});
