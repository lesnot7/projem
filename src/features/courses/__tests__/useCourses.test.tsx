import { renderHook, waitFor } from '@testing-library/react-native';

import { useRepositories } from '@/features/shared/RepositoryProvider';
import { useCourses } from '../useCourses';
import { newCourse, setupHarness } from '../testUtils/testHarness';

describe('useCourses', () => {
  it('başlangıçta yükleniyor, sonra listeyi getirir', async () => {
    const { repos, wrapper } = await setupHarness();
    await repos.courses.create(newCourse);
    await repos.courses.create({ ...newCourse, name: 'Fizik' });

    const { result } = await renderHook(() => useCourses(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.courses.map((c) => c.name)).toEqual(['Matematik', 'Fizik']);
    expect(result.current.error).toBeNull();
  });

  it('ders yoksa boş liste döner', async () => {
    const { wrapper } = await setupHarness();
    const { result } = await renderHook(() => useCourses(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.courses).toEqual([]);
  });

  it('remove: dersi soft-delete eder ve listeyi yeniler', async () => {
    const { repos, wrapper } = await setupHarness();
    const a = await repos.courses.create(newCourse);
    await repos.courses.create({ ...newCourse, name: 'Fizik' });

    const { result } = await renderHook(() => useCourses(), { wrapper });
    await waitFor(() => expect(result.current.courses).toHaveLength(2));
    await result.current.remove(a.id);

    await waitFor(() => expect(result.current.courses.map((c) => c.name)).toEqual(['Fizik']));
    expect(await repos.courses.getById(a.id, { includeDeleted: true })).not.toBeNull();
  });

  it('refresh: dışarıdan eklenen kaydı getirir', async () => {
    const { repos, wrapper } = await setupHarness();
    const { result } = await renderHook(() => useCourses(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    await repos.courses.create(newCourse);
    await result.current.refresh();
    await waitFor(() => expect(result.current.courses).toHaveLength(1));
  });

  it('liste hatasını error olarak döner ve yüklemeyi bitirir', async () => {
    const { repos, wrapper } = await setupHarness();
    jest.spyOn(repos.courses, 'list').mockRejectedValue(new Error('disk hatası'));
    const { result } = await renderHook(() => useCourses(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe('disk hatası');
  });
});

describe('useRepositories', () => {
  it('Provider dışında anlamlı hata fırlatır', async () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(renderHook(() => useRepositories())).rejects.toThrow(/RepositoryProvider/);
    spy.mockRestore();
  });
});
