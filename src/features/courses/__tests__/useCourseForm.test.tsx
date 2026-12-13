import { act, renderHook, waitFor } from '@testing-library/react-native';

import type { CourseFormField } from '../courseFormModel';
import { useCourseForm } from '../useCourseForm';
import { newCourse, setupHarness } from '../testUtils/testHarness';

type Hook = { current: ReturnType<typeof useCourseForm> };

async function fill(result: Hook, fields: Partial<Record<CourseFormField, string>>) {
  for (const [field, text] of Object.entries(fields)) {
    await act(async () => result.current.setField(field as CourseFormField, text));
  }
}

const validFields = { name: 'Matematik', weeklyHours: '4', theoryHours: '3' };

describe('useCourseForm: yeni kayıt', () => {
  it('geçerli formu kaydeder; ondalık virgül ve boş dönem doğru işlenir', async () => {
    const { repos, wrapper } = await setupHarness();
    const { result } = await renderHook(() => useCourseForm(), { wrapper });
    await fill(result, { name: '  Fizik ', weeklyHours: '4', theoryHours: '2,5', practiceHours: '1,5' });

    let ok = false;
    await act(async () => {
      ok = await result.current.save();
    });

    expect(ok).toBe(true);
    expect(result.current.done).toBe(true);
    expect(result.current.deleted).toBe(false); // kaydetme: detaya geri dönülür
    const [saved] = await repos.courses.list();
    expect(saved).toMatchObject({ name: 'Fizik', term: null, theoryHours: 2.5, practiceHours: 1.5, absenceLimitPercent: 30 });
  });

  it('geçersiz formda kaydetmez ve alan hatalarını döner', async () => {
    const { repos, wrapper } = await setupHarness();
    const { result } = await renderHook(() => useCourseForm(), { wrapper });

    let ok = true;
    await act(async () => {
      ok = await result.current.save();
    });

    expect(ok).toBe(false);
    expect(result.current.errors.name).toBeDefined();
    expect(result.current.errors.weeklyHours).toMatch(/sayı/); // boş alan 0 sayılmaz
    expect(result.current.done).toBe(false);
    expect(await repos.courses.list()).toHaveLength(0);
  });

  it('teori + uygulama haftalığı aşarsa kaydetmez', async () => {
    const { repos, wrapper } = await setupHarness();
    const { result } = await renderHook(() => useCourseForm(), { wrapper });
    await fill(result, { ...validFields, weeklyHours: '3', practiceHours: '2' });
    await act(async () => {
      await result.current.save();
    });
    expect(result.current.errors.weeklyHours).toMatch(/aşamaz/);
    expect(await repos.courses.list()).toHaveLength(0);
  });

  it('alan düzenlenince yalnızca o alanın hatası temizlenir', async () => {
    const { wrapper } = await setupHarness();
    const { result } = await renderHook(() => useCourseForm(), { wrapper });
    await act(async () => {
      await result.current.save();
    });
    expect(result.current.errors.name).toBeDefined();

    await fill(result, { name: 'Fizik' });
    expect(result.current.errors.name).toBeUndefined();
    expect(result.current.errors.weeklyHours).toBeDefined();
  });

  it('isDirty: başta false, değişince true, kaydedince false', async () => {
    const { wrapper } = await setupHarness();
    const { result } = await renderHook(() => useCourseForm(), { wrapper });
    expect(result.current.isDirty).toBe(false);

    await fill(result, validFields);
    expect(result.current.isDirty).toBe(true);

    await act(async () => {
      await result.current.save();
    });
    expect(result.current.isDirty).toBe(false);
  });

  it('isDirty: değişiklik geri alınırsa tekrar false olur', async () => {
    const { wrapper } = await setupHarness();
    const { result } = await renderHook(() => useCourseForm(), { wrapper });
    await fill(result, { name: 'x' });
    expect(result.current.isDirty).toBe(true);
    await fill(result, { name: '' });
    expect(result.current.isDirty).toBe(false);
  });

  it('çift dokunuş: eşzamanlı iki save tek kayıt oluşturur', async () => {
    const { repos, wrapper } = await setupHarness();
    const { result } = await renderHook(() => useCourseForm(), { wrapper });
    await fill(result, validFields);

    let results: boolean[] = [];
    await act(async () => {
      results = await Promise.all([result.current.save(), result.current.save()]);
    });

    expect(results).toEqual([true, false]);
    expect(await repos.courses.list()).toHaveLength(1);
  });

  it('kaydetme hatasında saveError set edilir, done olmaz, tekrar denenebilir', async () => {
    const { repos, wrapper } = await setupHarness();
    const create = jest.spyOn(repos.courses, 'createWithDefaults').mockRejectedValueOnce(new Error('disk dolu'));
    const { result } = await renderHook(() => useCourseForm(), { wrapper });
    await fill(result, validFields);

    let ok = true;
    await act(async () => {
      ok = await result.current.save();
    });
    expect(ok).toBe(false);
    expect(result.current.saveError).toBe('disk dolu');
    expect(result.current.done).toBe(false);
    expect(result.current.saving).toBe(false);

    await act(async () => {
      ok = await result.current.save();
    });
    expect(ok).toBe(true);
    expect(create).toHaveBeenCalledTimes(2);
    expect(result.current.saveError).toBeNull();
  });
});

describe('useCourseForm: düzenleme', () => {
  it('mevcut dersi yükler (isDirty false) ve güncellemeyi kaydeder', async () => {
    const { repos, wrapper } = await setupHarness();
    const course = await repos.courses.create({ ...newCourse, term: '2026 Güz' });
    const { result } = await renderHook(() => useCourseForm(course.id), { wrapper });

    expect(result.current.isEdit).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.values).toMatchObject({ name: 'Matematik', term: '2026 Güz', weeklyHours: '4' });
    expect(result.current.isDirty).toBe(false);

    await fill(result, { name: 'Analiz', term: '', finalMinGrade: '45' });
    expect(result.current.isDirty).toBe(true);
    await act(async () => {
      await result.current.save();
    });

    expect(await repos.courses.list()).toHaveLength(1);
    expect(await repos.courses.getById(course.id)).toMatchObject({ name: 'Analiz', term: null, finalMinGrade: 45 });
    expect(result.current.done).toBe(true);
  });

  it('olmayan veya silinmiş ders için notFound true olur', async () => {
    const { repos, wrapper } = await setupHarness();
    const gone = await repos.courses.create(newCourse);
    await repos.courses.softDelete(gone.id);

    const { result } = await renderHook(() => useCourseForm(gone.id), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.notFound).toBe(true);
  });

  it('remove: dersi soft-delete eder ve done olur; yeni modda false döner', async () => {
    const { repos, wrapper } = await setupHarness();
    const course = await repos.courses.create(newCourse);
    const { result } = await renderHook(() => useCourseForm(course.id), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    await fill(result, { name: 'değişti' }); // silme sonrası dirty uyarısı çıkmamalı

    let ok = false;
    await act(async () => {
      ok = await result.current.remove();
    });
    expect(ok).toBe(true);
    expect(result.current.done).toBe(true);
    expect(result.current.deleted).toBe(true);
    expect(result.current.isDirty).toBe(false);
    expect(await repos.courses.getById(course.id)).toBeNull();

    const fresh = await renderHook(() => useCourseForm(), { wrapper });
    await act(async () => {
      ok = await fresh.result.current.remove();
    });
    expect(ok).toBe(false);
  });
});
