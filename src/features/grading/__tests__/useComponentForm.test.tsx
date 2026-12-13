import type { ComponentType, ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react-native';

import { setupGradingHarness } from '../testUtils/testHarness';
import { useComponentForm } from '../useComponentForm';

async function open(courseId: string, wrapper: ComponentType<{ children: ReactNode }>, id?: string) {
  const hook = await renderHook(() => useComponentForm(courseId, id), { wrapper });
  await waitFor(() => expect(hook.result.current.loading).toBe(false));
  return hook;
}

describe('useComponentForm: ekleme', () => {
  it('boş derste final açık, makeup kapalı; final seçilince ad "Final" olur', async () => {
    const { course, wrapper } = await setupGradingHarness();
    const { result } = await open(course.id, wrapper);
    expect(result.current.kinds).toEqual({ regular: true, final: true, makeup: false });

    await act(async () => result.current.setKind('makeup')); // kapalı: yok sayılır
    expect(result.current.values.kind).toBe('regular');
    await act(async () => result.current.setKind('final'));
    expect(result.current.values).toMatchObject({ kind: 'final', name: 'Final' });
  });

  it('final varsa final kapalı, makeup açık; makeup\'ta ağırlık alanı gizli ve 0 kaydedilir', async () => {
    const { course, wrapper, add, repos } = await setupGradingHarness();
    await add('Final', 'final', 60, 40);
    const { result } = await open(course.id, wrapper);
    expect(result.current.kinds).toEqual({ regular: true, final: false, makeup: true });

    await act(async () => result.current.setKind('final')); // kapalı
    expect(result.current.values.kind).toBe('regular');
    await act(async () => result.current.setKind('makeup'));
    expect(result.current.showWeight).toBe(false);
    expect(result.current.values.name).toBe('Bütünleme');
    await act(async () => {
      await result.current.save();
    });
    const rows = await repos.gradeComponents.listByCourse(course.id);
    expect(rows.find((c) => c.kind === 'makeup')).toMatchObject({ weight: 0, score: null });
  });

  it('kind değişince elle yazılan ad korunur, otomatik öneri güncellenir', async () => {
    const { course, wrapper, add } = await setupGradingHarness();
    await add('Final', 'final', 60, null);
    const { result } = await open(course.id, wrapper);
    await act(async () => result.current.setField('name', 'Ek sınav'));
    await act(async () => result.current.setKind('makeup'));
    expect(result.current.values.name).toBe('Ek sınav');
  });

  it('boş not null, 0 notu 0, virgüllü ağırlık/not kaydedilir', async () => {
    const { course, wrapper, repos } = await setupGradingHarness();
    const { result } = await open(course.id, wrapper);
    await act(async () => {
      result.current.setField('name', 'Quiz');
      result.current.setField('weight', '12,5');
      result.current.setField('score', '0');
    });
    await act(async () => {
      await result.current.save();
    });
    const [saved] = await repos.gradeComponents.listByCourse(course.id);
    expect(saved).toMatchObject({ name: 'Quiz', kind: 'regular', weight: 12.5, score: 0 });
    expect(result.current.done).toBe(true);
  });

  it('geçersiz formda kaydetmez ve alan hatası verir', async () => {
    const { course, wrapper, repos } = await setupGradingHarness();
    const { result } = await open(course.id, wrapper);
    let ok = true;
    await act(async () => {
      ok = await result.current.save();
    });
    expect(ok).toBe(false);
    expect(result.current.errors.name).toBeTruthy();
    expect(await repos.gradeComponents.listByCourse(course.id)).toHaveLength(0);
  });
});

describe('useComponentForm: düzenleme ve silme', () => {
  it('düzenlemede tür değişmez; not temizlenince null olur', async () => {
    const { course, wrapper, add, repos } = await setupGradingHarness();
    const vize = await add('Vize', 'regular', 40, 55);
    const { result } = await open(course.id, wrapper, vize.id);
    expect(result.current.values).toMatchObject({ name: 'Vize', weight: '40', score: '55' });

    await act(async () => result.current.setKind('final'));
    expect(result.current.values.kind).toBe('regular');
    await act(async () => result.current.setField('score', ''));
    await act(async () => {
      await result.current.save();
    });
    expect((await repos.gradeComponents.getById(vize.id))?.score).toBeNull();
  });

  it('bütünleme düzenlenirken ağırlık gizli, kayıt ağırlığı 0 bırakır', async () => {
    const { course, wrapper, add, repos } = await setupGradingHarness();
    await add('Final', 'final', 60, 40);
    const makeup = await add('Bütünleme', 'makeup', 0, null);
    const { result } = await open(course.id, wrapper, makeup.id);
    expect(result.current.showWeight).toBe(false);
    await act(async () => result.current.setField('score', '70'));
    await act(async () => {
      await result.current.save();
    });
    expect(await repos.gradeComponents.getById(makeup.id)).toMatchObject({ weight: 0, score: 70 });
  });

  it('deleteCascades: son final + aktif makeup varken true', async () => {
    const { course, wrapper, add } = await setupGradingHarness();
    const fin = await add('Final', 'final', 60, 40);
    const alone = await open(course.id, wrapper, fin.id);
    expect(alone.result.current.deleteCascades).toBe(false);

    await add('Bütünleme', 'makeup', 0, null);
    const withMakeup = await open(course.id, wrapper, fin.id);
    expect(withMakeup.result.current.deleteCascades).toBe(true);
  });

  it('remove soft-delete eder; bağlı bütünleme de gizlenir', async () => {
    const { course, wrapper, add, repos } = await setupGradingHarness();
    const fin = await add('Final', 'final', 60, 40);
    await add('Bütünleme', 'makeup', 0, 70);
    const { result } = await open(course.id, wrapper, fin.id);
    await act(async () => {
      await result.current.remove();
    });
    expect(result.current.done).toBe(true);
    expect(await repos.gradeComponents.listByCourse(course.id)).toEqual([]);
  });

  it('olmayan bileşen için notFound', async () => {
    const { course, wrapper } = await setupGradingHarness();
    const { result } = await open(course.id, wrapper, 'yok');
    expect(result.current.notFound).toBe(true);
  });
});
