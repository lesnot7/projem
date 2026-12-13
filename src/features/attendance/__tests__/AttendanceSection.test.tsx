import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';

import { AttendanceSection } from '../AttendanceSection';
import { setupAttendanceHarness } from '../testUtils/testHarness';

jest.mock('expo-router', () => jest.requireActual('../../shared/testUtils/mockExpoRouter').createExpoRouterMock());

// Yerel 00:30 (UTC+3'te toISOString önceki günü verirdi): tarih 5 Mart olmalı.
const NOW = () => new Date(2026, 2, 5, 0, 30);

beforeEach(() => jest.clearAllMocks());

describe('AttendanceSection', () => {
  it('özet: teori ve uygulama limitleri, kalan hak ve durum', async () => {
    const { course, wrapper, add } = await setupAttendanceHarness();
    await add(9, 'theory');
    await render(<AttendanceSection courseId={course.id} now={NOW} />, { wrapper });
    expect(await screen.findByText('Kritik')).toBeTruthy();
    expect(screen.getByText('Teori: 9 / 12 saat · 3 saat hakkın kaldı')).toBeTruthy();
    expect(screen.getByText('Uygulama: 0 / 4 saat · 4 saat hakkın kaldı')).toBeTruthy();
    expect(screen.getByText('05.03.2026 · 9 saat · Teori')).toBeTruthy();
  });

  it('boşken boş durum gösterir; tarih yerel bugündür', async () => {
    const { course, wrapper } = await setupAttendanceHarness();
    await render(<AttendanceSection courseId={course.id} now={NOW} />, { wrapper });
    expect(await screen.findByText('Henüz devamsızlık kaydı yok.')).toBeTruthy();
    expect(screen.getByLabelText('Tarih (GG.AA.YYYY)').props.value).toBe('05.03.2026');
    await fireEvent.press(screen.getByRole('button', { name: 'Dün' }));
    expect(screen.getByLabelText('Tarih (GG.AA.YYYY)').props.value).toBe('04.03.2026');
  });

  it('ekler: kayıt DB\'ye yazılır, özet güncellenir, saat alanı temizlenir', async () => {
    const { course, repos, wrapper } = await setupAttendanceHarness();
    await render(<AttendanceSection courseId={course.id} now={NOW} />, { wrapper });
    await fireEvent.changeText(await screen.findByLabelText('Ders saati'), '2,5');
    await fireEvent.press(screen.getByRole('button', { name: 'Ekle' }));

    expect(await screen.findByText('Teori: 2,5 / 12 saat · 9,5 saat hakkın kaldı')).toBeTruthy();
    const [row] = await repos.absences.listByCourse(course.id);
    expect(row).toMatchObject({ date: '2026-03-05', hours: 2.5, type: 'theory', note: null });
    expect(screen.getByLabelText('Ders saati').props.value).toBe('');
  });

  it('geçersiz girişte hata gösterir ve kaydetmez', async () => {
    const { course, repos, wrapper } = await setupAttendanceHarness();
    await render(<AttendanceSection courseId={course.id} now={NOW} />, { wrapper });
    await fireEvent.changeText(await screen.findByLabelText('Tarih (GG.AA.YYYY)'), '31.02.2026');
    await fireEvent.changeText(screen.getByLabelText('Ders saati'), '0');
    await fireEvent.press(screen.getByRole('button', { name: 'Ekle' }));
    expect(screen.getByText('Tarihi GG.AA.YYYY olarak girin.')).toBeTruthy();
    expect(screen.getByText(/en çok 24/)).toBeTruthy();
    expect(await repos.absences.listByCourse(course.id)).toHaveLength(0);
  });

  it('uygulama saati 0 olan derste Uygulama türü kapalıdır; teori seçili gelir', async () => {
    const { course, wrapper } = await setupAttendanceHarness({ practiceHours: 0, weeklyHours: 3 });
    await render(<AttendanceSection courseId={course.id} now={NOW} />, { wrapper });
    const practice = await screen.findByRole('button', { name: 'Uygulama' });
    expect(practice.props.accessibilityState.disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'Teori' }).props.accessibilityState.selected).toBe(true);
    expect(screen.queryByText(/^Uygulama: /)).toBeNull();
  });

  it('teori saati 0 olan derste ilk açık tür (Uygulama) seçili gelir', async () => {
    const { course, wrapper } = await setupAttendanceHarness({ theoryHours: 0, practiceHours: 2, weeklyHours: 2 });
    await render(<AttendanceSection courseId={course.id} now={NOW} />, { wrapper });
    const theory = await screen.findByRole('button', { name: 'Teori' });
    expect(theory.props.accessibilityState.disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'Uygulama' }).props.accessibilityState.selected).toBe(true);
  });

  it('silmeden önce onay ister; onaylanınca soft-delete olur ve özet güncellenir', async () => {
    const { course, repos, wrapper, add } = await setupAttendanceHarness();
    const a = await add(13, 'theory');
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    await render(<AttendanceSection courseId={course.id} now={NOW} />, { wrapper });
    expect(await screen.findByText('Aşıldı')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: '05.03.2026 kaydını sil' }));
    const buttons = alert.mock.calls[0][2];
    await act(async () => buttons?.find((b) => b.style === 'destructive')?.onPress?.());

    expect(await screen.findByText('Güvende')).toBeTruthy();
    expect(await repos.absences.getById(a.id)).toBeNull();
    expect(await repos.absences.getById(a.id, { includeDeleted: true })).not.toBeNull();
  });

  it('uygulama için ayrı limit kullanılır', async () => {
    const { course, wrapper } = await setupAttendanceHarness({ practiceHours: 3, weeklyHours: 6, practiceAbsenceLimitPercent: 20 });
    await render(<AttendanceSection courseId={course.id} now={NOW} />, { wrapper });
    expect(await screen.findByText('Uygulama: 0 / 8 saat · 8 saat hakkın kaldı')).toBeTruthy(); // 42 × %20 = 8,4
  });
});
