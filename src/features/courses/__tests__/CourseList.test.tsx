import { fireEvent, render, screen } from '@testing-library/react-native';
import { Dimensions, StyleSheet } from 'react-native';

import { CourseList } from '../CourseList';
import { newCourse, setupHarness } from '../testUtils/testHarness';

jest.mock('expo-router', () => jest.requireActual('../../shared/testUtils/mockExpoRouter').createExpoRouterMock());
const { __router: router } = jest.requireMock('expo-router');

beforeEach(() => jest.clearAllMocks());

describe('CourseList', () => {
  it('ders yoksa boş durum gösterir ve "Ders ekle" yeni forma götürür', async () => {
    const { wrapper } = await setupHarness();
    await render(<CourseList />, { wrapper });

    expect(await screen.findByText('Henüz ders eklemedin.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Ders ekle' }));
    expect(router.push).toHaveBeenCalledWith('/course/new');
  });

  it('dersleri listeler; karta dokununca düzenleme ekranına gider', async () => {
    const { repos, wrapper } = await setupHarness();
    await repos.courses.create({ ...newCourse, term: '2026 Güz' });
    const fizik = await repos.courses.create({ ...newCourse, name: 'Fizik' });
    await render(<CourseList />, { wrapper });

    expect(await screen.findByText('Matematik')).toBeTruthy();
    expect(screen.getByText('2026 Güz')).toBeTruthy();
    expect(screen.getAllByText(/Haftalık 4 saat · Devamsızlık %30 · Geçme 50/)).toHaveLength(2);

    await fireEvent.press(screen.getByRole('button', { name: 'Fizik' }));
    expect(router.push).toHaveBeenCalledWith(`/course/${fizik.id}`);
  });

  describe('sütun genişliği', () => {
    const original = Dimensions.get('window');
    afterEach(() => Dimensions.set({ window: original }));
    const widthOf = (id: string) => StyleSheet.flatten(screen.getByTestId(`course-cell-${id}`).props.style).width;

    it('tablette tek kalan son kart satırı doldurmaz (yarım genişlik)', async () => {
      Dimensions.set({ window: { width: 820, height: 1000, scale: 2, fontScale: 1 } });
      const { repos, wrapper } = await setupHarness();
      const ids = [];
      for (const name of ['A', 'B', 'C']) ids.push((await repos.courses.create({ ...newCourse, name })).id);
      await render(<CourseList />, { wrapper });
      await screen.findByText('C');
      ids.forEach((id) => expect(widthOf(id)).toBe('50%'));
    });

    it('telefonda kartlar tam genişlik', async () => {
      Dimensions.set({ window: { width: 390, height: 800, scale: 2, fontScale: 1 } });
      const { repos, wrapper } = await setupHarness();
      const course = await repos.courses.create(newCourse);
      await render(<CourseList />, { wrapper });
      await screen.findByText('Matematik');
      expect(widthOf(course.id)).toBe('100%');
    });
  });

  it('ondalıklı sayıları virgülle gösterir', async () => {
    const { repos, wrapper } = await setupHarness();
    await repos.courses.create({ ...newCourse, weeklyHours: 4.5, theoryHours: 3, practiceHours: 1.5 });
    await render(<CourseList />, { wrapper });
    expect(await screen.findByText(/Haftalık 4,5 saat/)).toBeTruthy();
  });

  it('silinen ders listede görünmez', async () => {
    const { repos, wrapper } = await setupHarness();
    const gone = await repos.courses.create(newCourse);
    await repos.courses.create({ ...newCourse, name: 'Fizik' });
    await repos.courses.softDelete(gone.id);
    await render(<CourseList />, { wrapper });

    expect(await screen.findByText('Fizik')).toBeTruthy();
    expect(screen.queryByText('Matematik')).toBeNull();
  });

  it('yükleme hatasında mesaj gösterir; "Tekrar dene" yeniden okur', async () => {
    const { repos, wrapper } = await setupHarness();
    const list = jest.spyOn(repos.courses, 'list').mockRejectedValue(new Error('disk hatası'));
    await render(<CourseList />, { wrapper });
    expect(await screen.findByText(/disk hatası/)).toBeTruthy();

    list.mockRestore();
    await repos.courses.create(newCourse);
    await fireEvent.press(screen.getByRole('button', { name: 'Tekrar dene' }));
    expect(await screen.findByText('Matematik')).toBeTruthy();
  });
});
