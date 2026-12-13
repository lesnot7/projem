import { renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { useBottomInset } from '../useBottomInset';

const withInsets = (bottom: number) =>
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <SafeAreaInsetsContext.Provider value={{ top: 24, left: 0, right: 0, bottom }}>
        {children}
      </SafeAreaInsetsContext.Provider>
    );
  };

describe('useBottomInset', () => {
  it('sistem alt çubuğu yüksekliğini döner', async () => {
    const { result } = await renderHook(() => useBottomInset(), { wrapper: withInsets(34) });
    expect(result.current).toBe(34);
  });

  it('çentiksiz/butonsuz cihazda 0 döner', async () => {
    const { result } = await renderHook(() => useBottomInset(), { wrapper: withInsets(0) });
    expect(result.current).toBe(0);
  });

  it('SafeAreaProvider yoksa (testler) hata vermeden 0 döner', async () => {
    const { result } = await renderHook(() => useBottomInset());
    expect(result.current).toBe(0);
  });
});
