import { fireEvent, render, screen } from '@testing-library/react-native';

import { CourseList } from '../CourseList';
import { newCourse, setupHarness } from '../testUtils/testHarness';

jest.mock('expo-router', () => jest.requireActual('../testUtils/mockExpoRouter').createExpoRouterMock());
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
