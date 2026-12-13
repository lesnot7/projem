import { act, renderHook, waitFor } from '@testing-library/react-native';

import { setupGradingHarness } from '../testUtils/testHarness';
import { useGrading } from '../useGrading';

describe('useGrading', () => {
  it('bileşenleri okur ve sonucu hesaplar (Veri Yapıları: final boş)', async () => {
    const { course, wrapper, add } = await setupGradingHarness();
    await add('Vize', 'regular', 40, 55);
    await add('Final', 'final', 60, null);
    const { result } = await renderHook(() => useGrading(course.id), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.components.map((c) => c.name)).toEqual(['Vize', 'Final']);
    expect(result.current.result).toMatchObject({ average: 55, status: 'pending' });
    expect(result.current.result?.target).toBeCloseTo(63.3333, 3);
  });

  it('refresh yeni bileşeni yansıtır', async () => {
    const { course, wrapper, add } = await setupGradingHarness();
    const { result } = await renderHook(() => useGrading(course.id), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.components).toEqual([]);

    await add('Vize', 'regular', 100, 80);
    await act(async () => {
      await result.current.refresh();
    });
    expect(result.current.result).toMatchObject({ average: 80, status: 'pass' });
  });

  it('ders yoksa course null döner', async () => {
    const { wrapper } = await setupGradingHarness();
    const { result } = await renderHook(() => useGrading('yok'), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.course).toBeNull();
    expect(result.current.result).toBeNull();
  });
});
