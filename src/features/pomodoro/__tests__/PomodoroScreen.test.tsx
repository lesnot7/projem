import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { PomodoroScreen } from '../PomodoroScreen';
import { setupPomodoroHarness } from '../testUtils/testHarness';

const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));

const courseInput = {
  name: 'Fizik', term: null, weeklyHours: 3, theoryHours: 3, practiceHours: 0, absenceLimitPercent: 30,
  semesterWeeks: 14, practiceAbsenceLimitPercent: null, passingGrade: 50, finalMinGrade: null,
};

describe('PomodoroScreen', () => {
  it('boştayken varsayılan 25/5 ile iki başlatma düğmesi ve bugünün sayacı görünür', async () => {
    const h = await setupPomodoroHarness();
    await render(<PomodoroScreen />, { wrapper: h.wrapper });
    expect(await screen.findByText('Bugün: 0 oturum · 0 dk')).toBeTruthy();
    expect(screen.getByText('25:00')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Çalışmayı başlat (25 dk)' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Molayı başlat (5 dk)' })).toBeTruthy();
  });

  it('hazır süre 50/10 seçilince düğmeler güncellenir ve ayar kalıcı olur', async () => {
    const h = await setupPomodoroHarness();
    await render(<PomodoroScreen />, { wrapper: h.wrapper });
    await fireEvent.press(await screen.findByRole('radio', { name: '50 / 10' }));
    expect(await screen.findByRole('button', { name: 'Çalışmayı başlat (50 dk)' })).toBeTruthy();
    await waitFor(async () => expect(await h.repos.settings.get('pomodoro.workMin')).toBe('50'));
    expect(await h.repos.settings.get('pomodoro.breakMin')).toBe('10');
  });

  it('özel süre: geçerli değer kaydedilir, geçersiz değer hata gösterir', async () => {
    const h = await setupPomodoroHarness();
    await render(<PomodoroScreen />, { wrapper: h.wrapper });
    await fireEvent.press(await screen.findByRole('radio', { name: 'Özel' }));
    const work = screen.getByLabelText('Çalışma (dk)');
    await fireEvent.changeText(work, '35');
    await fireEvent(work, 'blur');
    expect(await screen.findByRole('button', { name: 'Çalışmayı başlat (35 dk)' })).toBeTruthy();

    await fireEvent.changeText(work, '500');
    await fireEvent(work, 'blur');
    expect(await screen.findByText(/1 ile 180 dakika/)).toBeTruthy();
  });

  it('başlatma → duraklat → devam → iptal akışı ve süre/ders seçimi kilidi', async () => {
    const h = await setupPomodoroHarness();
    const course = await h.repos.courses.create(courseInput);
    await render(<PomodoroScreen />, { wrapper: h.wrapper });
    await fireEvent.press(await screen.findByRole('radio', { name: 'Fizik' }));
    await press(/Çalışmayı başlat/);

    expect(await screen.findByText('Çalışma')).toBeTruthy();
    expect(screen.getByRole('radio', { name: '50 / 10' }).props.accessibilityState.disabled).toBe(true); // çalışırken kilitli
    const [row] = await h.repos.focusSessions.list();
    expect(row.courseId).toBe(course.id);

    await press('Duraklat');
    expect(await screen.findByText('Çalışma (duraklatıldı)')).toBeTruthy();
    await press('Devam et');
    expect(await screen.findByText('Çalışma')).toBeTruthy();

    await press('İptal et');
    expect(await screen.findByRole('button', { name: 'Molayı başlat (5 dk)' })).toBeTruthy();
    expect(await h.repos.focusSessions.list()).toHaveLength(0);
  });

  it('bitişte uyarı ve sonraki aşama önerisi çıkar; sayaç bugüne eklenir', async () => {
    const h = await setupPomodoroHarness();
    jest.useFakeTimers({ now: Date.now() });
    try {
      await render(<PomodoroScreen />, { wrapper: h.wrapper });
      await press(/Çalışmayı başlat/);
      await act(async () => {
        jest.advanceTimersByTime(26 * 60_000); // gerçek saat ilerler; tik sayısına bakılmaz
      });
      expect(await screen.findByText(/Çalışma bitti/)).toBeTruthy();
      expect(await screen.findByText('Bugün: 1 oturum · 25 dk')).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });
});
