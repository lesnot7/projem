import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { CourseDetail } from '../CourseDetail';
import { newCourse, setupHarness } from '../testUtils/testHarness';

jest.mock('expo-router', () => jest.requireActual('../../shared/testUtils/mockExpoRouter').createExpoRouterMock());
const { __router: router } = jest.requireMock('expo-router');

beforeEach(() => {
  jest.clearAllMocks();
  router.canGoBack.mockReturnValue(true);
});

describe('CourseDetail', () => {
  it('ders bilgilerini gösterir', async () => {
    const { repos, wrapper } = await setupHarness();
    const course = await repos.courses.create({ ...newCourse, name: 'Fizik', term: '2026 Güz' });
    await render(<CourseDetail courseId={course.id} />, { wrapper });

    expect(await screen.findByText('Fizik')).toBeTruthy();
    expect(screen.getByText('2026 Güz')).toBeTruthy();
    expect(screen.getByText(/Haftalık 4 saat/)).toBeTruthy();
  });

  it('children ders bilgisinin altında gösterilir', async () => {
    const { repos, wrapper } = await setupHarness();
    const course = await repos.courses.create(newCourse);
    await render(
      <CourseDetail courseId={course.id}>
        <Text>Not bölümü</Text>
      </CourseDetail>,
      { wrapper },
    );
    expect(await screen.findByText('Not bölümü')).toBeTruthy();
  });

  it('"Düzenle" düzenleme ekranına gider', async () => {
    const { repos, wrapper } = await setupHarness();
    const course = await repos.courses.create(newCourse);
    await render(<CourseDetail courseId={course.id} />, { wrapper });

    await fireEvent.press(await screen.findByRole('button', { name: 'Düzenle' }));
    expect(router.push).toHaveBeenCalledWith(`/course/${course.id}/edit`);
  });

  it('ders yoksa "Ders bulunamadı." gösterir ve geri döner', async () => {
    const { wrapper } = await setupHarness();
    await render(<CourseDetail courseId="yok" />, { wrapper });

    expect(await screen.findByText('Ders bulunamadı.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Geri dön' }));
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('geri dönülecek yer yoksa listeye yönlendirir', async () => {
    router.canGoBack.mockReturnValue(false);
    const { wrapper } = await setupHarness();
    await render(<CourseDetail courseId="yok" />, { wrapper });

    await fireEvent.press(await screen.findByRole('button', { name: 'Geri dön' }));
    expect(router.replace).toHaveBeenCalledWith('/');
  });
});
