import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Alert, type AlertButton } from 'react-native';

import { CourseForm } from '../CourseForm';
import { newCourse, setupHarness } from '../testUtils/testHarness';

jest.mock('expo-router', () => jest.requireActual('../../shared/testUtils/mockExpoRouter').createExpoRouterMock());
const { __router: router, __navigation: navigation } = jest.requireMock('expo-router');

beforeEach(() => {
  jest.clearAllMocks();
  router.canGoBack.mockReturnValue(true);
});

const type = (label: string, text: string) =>
  fireEvent.changeText(screen.getByLabelText(label), text);
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

function lastAlertButtons(): AlertButton[] {
  const calls = (Alert.alert as jest.Mock).mock.calls;
  return calls[calls.length - 1][2];
}

describe('CourseForm: yeni ders', () => {
  it('boş formda kaydetmez ve hata mesajlarını gösterir', async () => {
    const { repos, wrapper } = await setupHarness();
    await render(<CourseForm />, { wrapper });
    await press('Kaydet');

    expect(screen.getByText('Ders adı boş olamaz.')).toBeTruthy();
    expect(await repos.courses.list()).toHaveLength(0);
    expect(router.back).not.toHaveBeenCalled();
  });

  it('doldurulan formu (ondalık virgülle) kaydeder ve geri döner', async () => {
    const { repos, wrapper } = await setupHarness();
    await render(<CourseForm />, { wrapper });
    await type('Ders adı', 'Fizik');
    await type('Haftalık saat', '4,5');
    await type('Teori saati', '3');
    await press('Kaydet');

    await waitFor(() => expect(router.back).toHaveBeenCalledTimes(1));
    const [saved] = await repos.courses.list();
    expect(saved).toMatchObject({ name: 'Fizik', weeklyHours: 4.5, theoryHours: 3 });
  });

  it('geri dönülecek yer yoksa ana ekrana yönlendirir', async () => {
    router.canGoBack.mockReturnValue(false);
    const { wrapper } = await setupHarness();
    await render(<CourseForm />, { wrapper });
    await type('Ders adı', 'Fizik');
    await type('Haftalık saat', '4');
    await type('Teori saati', '4');
    await press('Kaydet');

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
    expect(router.back).not.toHaveBeenCalled();
  });

  it('düzenleme olmadığı için Sil butonu görünmez', async () => {
    const { wrapper } = await setupHarness();
    await render(<CourseForm />, { wrapper });
    expect(screen.queryByRole('button', { name: 'Sil' })).toBeNull();
  });
});

describe('CourseForm: düzenleme ve silme', () => {
  it('mevcut değerleri gösterir ve güncellemeyi kaydeder', async () => {
    const { repos, wrapper } = await setupHarness();
    const course = await repos.courses.create(newCourse);
    await render(<CourseForm courseId={course.id} />, { wrapper });

    expect(await screen.findByDisplayValue('Matematik')).toBeTruthy();
    await type('Ders adı', 'Analiz');
    await press('Kaydet');

    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect((await repos.courses.getById(course.id))?.name).toBe('Analiz');
  });

  it('olmayan ders için "Ders bulunamadı" gösterir', async () => {
    const { wrapper } = await setupHarness();
    await render(<CourseForm courseId="yok" />, { wrapper });
    expect(await screen.findByText('Ders bulunamadı.')).toBeTruthy();
  });

  it('Sil: onay metni kaskadı belirtir; onaylayınca soft-delete eder ve listeye döner', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const { repos, wrapper } = await setupHarness();
    const course = await repos.courses.create(newCourse);
    await render(<CourseForm courseId={course.id} />, { wrapper });
    await screen.findByDisplayValue('Matematik');

    await press('Sil');
    expect(alert).toHaveBeenCalledWith(
      'Dersi sil',
      expect.stringMatching(/Matematik.*bağlı not, devamsızlık/),
      expect.any(Array),
    );
    expect(await repos.courses.getById(course.id)).not.toBeNull(); // henüz onaylanmadı

    lastAlertButtons().find((b) => b.text === 'Sil')?.onPress?.();
    await waitFor(() => expect(router.dismissTo).toHaveBeenCalledWith('/'));
    expect(router.back).not.toHaveBeenCalled(); // silinen dersin detayına dönülmez
    expect(await repos.courses.getById(course.id)).toBeNull();
    alert.mockRestore();
  });

  it('Sil: İptal edilirse ders silinmez', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const { repos, wrapper } = await setupHarness();
    const course = await repos.courses.create(newCourse);
    await render(<CourseForm courseId={course.id} />, { wrapper });
    await screen.findByDisplayValue('Matematik');

    await press('Sil');
    expect(lastAlertButtons().find((b) => b.text === 'İptal')?.onPress).toBeUndefined();
    expect(await repos.courses.getById(course.id)).not.toBeNull();
    expect(router.back).not.toHaveBeenCalled();
    alert.mockRestore();
  });
});

describe('CourseForm: kaydedilmemiş değişiklik koruması', () => {
  const listener = () => navigation.addListener.mock.calls.at(-1)?.[1];

  it('değişiklik yokken dinleyici kaydedilmez', async () => {
    const { wrapper } = await setupHarness();
    await render(<CourseForm />, { wrapper });
    expect(navigation.addListener).not.toHaveBeenCalled();
  });

  it('değişiklik varken çıkış engellenir ve onay sorulur; "Çık" işlemi sürdürür', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const { wrapper } = await setupHarness();
    await render(<CourseForm />, { wrapper });
    await type('Ders adı', 'Fizik');

    expect(navigation.addListener).toHaveBeenCalledWith('beforeRemove', expect.any(Function));
    const event = { preventDefault: jest.fn(), data: { action: { type: 'GO_BACK' } } };
    listener()(event);

    expect(event.preventDefault).toHaveBeenCalled();
    expect(alert).toHaveBeenCalledWith('Değişiklikler kaybolacak', expect.any(String), expect.any(Array));
    lastAlertButtons().find((b) => b.text === 'Çık')?.onPress?.();
    expect(navigation.dispatch).toHaveBeenCalledWith({ type: 'GO_BACK' });
    alert.mockRestore();
  });

  it('"Düzenlemeye devam" çıkışı sürdürmez', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const { wrapper } = await setupHarness();
    await render(<CourseForm />, { wrapper });
    await type('Ders adı', 'Fizik');
    listener()({ preventDefault: jest.fn(), data: { action: {} } });

    expect(lastAlertButtons().find((b) => b.style === 'cancel')?.onPress).toBeUndefined();
    expect(navigation.dispatch).not.toHaveBeenCalled();
    alert.mockRestore();
  });

  it('değişiklik geri alınınca dinleyici kaldırılır', async () => {
    const unsubscribe = jest.fn();
    navigation.addListener.mockReturnValue(unsubscribe);
    const { wrapper } = await setupHarness();
    await render(<CourseForm />, { wrapper });
    await type('Ders adı', 'Fizik');
    await type('Ders adı', '');
    expect(unsubscribe).toHaveBeenCalled();
  });
});

describe('CourseForm: devamsızlık alanları', () => {
  const PRACTICE_LABEL = 'Uygulama devamsızlık sınırı (%, boş = genel)';

  it('uygulama limiti yalnızca uygulama saati > 0 iken görünür', async () => {
    const { wrapper } = await setupHarness();
    await render(<CourseForm />, { wrapper });
    expect(screen.queryByLabelText(PRACTICE_LABEL)).toBeNull(); // varsayılan uygulama saati 0
    await type('Uygulama saati', '2');
    expect(screen.getByLabelText(PRACTICE_LABEL).props.value).toBe('20');
    await type('Uygulama saati', '0');
    expect(screen.queryByLabelText(PRACTICE_LABEL)).toBeNull();
  });

  it('hafta sayısı 14 gelir; kaydedilir; uygulama limiti boşsa null kalır', async () => {
    const { repos, wrapper } = await setupHarness();
    await render(<CourseForm />, { wrapper });
    expect(screen.getByLabelText('Dönem hafta sayısı').props.value).toBe('14');
    await type('Ders adı', 'Kimya');
    await type('Haftalık saat', '4');
    await type('Teori saati', '3');
    await type('Uygulama saati', '1');
    await type('Dönem hafta sayısı', '16');
    await type(PRACTICE_LABEL, '');
    await press('Kaydet');

    await waitFor(() => expect(router.back).toHaveBeenCalledTimes(1));
    const [saved] = await repos.courses.list();
    expect(saved).toMatchObject({ semesterWeeks: 16, practiceAbsenceLimitPercent: null });
  });

  it('geçersiz hafta sayısını reddeder', async () => {
    const { repos, wrapper } = await setupHarness();
    await render(<CourseForm />, { wrapper });
    await type('Ders adı', 'Kimya');
    await type('Haftalık saat', '4');
    await type('Teori saati', '4');
    await type('Dönem hafta sayısı', '60');
    await press('Kaydet');
    expect(screen.getByText('Hafta sayısı 1 ile 52 arasında tam sayı olmalı.')).toBeTruthy();
    expect(await repos.courses.list()).toHaveLength(0);
  });
});
