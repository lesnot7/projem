import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';

import { GradingSection } from '../GradingSection';
import { setupGradingHarness } from '../testUtils/testHarness';

jest.mock('expo-router', () => jest.requireActual('../../shared/testUtils/mockExpoRouter').createExpoRouterMock());

beforeEach(() => jest.clearAllMocks());

describe('satır içi kartlar', () => {
  it('boşken boş durum ve "+ Sınav ekle" gösterir; ekleyince DB\'ye "Sınav" satırı yazılır', async () => {
    const { course, repos, wrapper } = await setupGradingHarness();
    await render(<GradingSection courseId={course.id} />, { wrapper });
    expect(await screen.findByText('Henüz sınav / ödev eklenmedi.')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: '+ Sınav ekle' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Normal ekle' })); // Final de seçilebildiği için menü açılır
    expect(await screen.findByDisplayValue('Sınav')).toBeTruthy();
    const rows = await repos.gradeComponents.listByCourse(course.id);
    expect(rows.map((r) => [r.name, r.kind, r.weight, r.score])).toEqual([['Sınav', 'regular', 0, null]]);
  });

  it('kartlar ad, ağırlık ve notu gösterir; bütünlemede ağırlık alanı yok', async () => {
    const { course, wrapper, add } = await setupGradingHarness();
    await add('Vize', 'regular', 40, 55.5);
    await add('Final', 'final', 60, null);
    await add('Bütünleme', 'makeup', 0, 0);
    await render(<GradingSection courseId={course.id} />, { wrapper });

    expect(await screen.findByDisplayValue('Vize')).toBeTruthy();
    expect(screen.getByDisplayValue('55,5')).toBeTruthy();
    expect(screen.getByDisplayValue('0')).toBeTruthy(); // sıfır not boş değil
    expect(screen.getAllByLabelText('Ağırlık (%)')).toHaveLength(2); // makeup'ta yok
    expect(screen.getByText('Final yerine geçer')).toBeTruthy();
    expect(screen.getByText('Toplam ağırlık %100')).toBeTruthy();
  });

  it('not odaktan çıkınca kaydedilir ve sonuç kartı güncellenir', async () => {
    const { course, repos, wrapper, add } = await setupGradingHarness();
    const vize = await add('Vize', 'regular', 40, null);
    await add('Final', 'final', 60, null);
    await render(<GradingSection courseId={course.id} />, { wrapper });
    const [scoreInput] = await screen.findAllByLabelText('Not (0–100)');

    await fireEvent.changeText(scoreInput, '55,5');
    expect((await repos.gradeComponents.getById(vize.id))?.score).toBeNull(); // blur'a kadar yazılmaz
    await fireEvent(scoreInput, 'blur');

    await screen.findByText(/55,5/);
    expect((await repos.gradeComponents.getById(vize.id))?.score).toBe(55.5);
  });

  it('geçersiz not kaydedilmez ve hata gösterilir', async () => {
    const { course, repos, wrapper, add } = await setupGradingHarness();
    const vize = await add('Vize', 'regular', 40, 50);
    await render(<GradingSection courseId={course.id} />, { wrapper });
    const [scoreInput] = await screen.findAllByLabelText('Not (0–100)');

    await fireEvent.changeText(scoreInput, '150');
    await fireEvent(scoreInput, 'blur');

    expect(await screen.findByText(/0 ile 100 arasında/)).toBeTruthy();
    expect((await repos.gradeComponents.getById(vize.id))?.score).toBe(50);
  });

  it('Final silinirken bütünlemenin de silineceği yazılır; onayda ikisi de silinir', async () => {
    const { course, repos, wrapper, add } = await setupGradingHarness();
    await add('Vize', 'regular', 40, 55);
    const final = await add('Final', 'final', 60, 40);
    await add('Bütünleme', 'makeup', 0, 70);
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    await render(<GradingSection courseId={course.id} />, { wrapper });

    await fireEvent.press(await screen.findByRole('button', { name: 'Final sil' }));
    const [, message, buttons] = alert.mock.calls[0];
    expect(message).toMatch(/Bütünleme sınavı ve notu da birlikte silinecek/);
    await act(async () => buttons?.find((b) => b.style === 'destructive')?.onPress?.());

    await screen.findByText('Toplam ağırlık %40');
    expect(await repos.gradeComponents.getById(final.id)).toBeNull();
    expect(await repos.gradeComponents.listByCourse(course.id)).toHaveLength(1);
  });

  it('Final varken menüde Bütünleme seçilebilir, Final seçilemez', async () => {
    const { course, repos, wrapper, add } = await setupGradingHarness();
    await add('Final', 'final', 100, null);
    await render(<GradingSection courseId={course.id} />, { wrapper });

    await fireEvent.press(await screen.findByRole('button', { name: '+ Sınav ekle' }));
    expect(screen.queryByRole('button', { name: 'Final ekle' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Bütünleme ekle' }));

    await screen.findByDisplayValue('Bütünleme');
    const rows = await repos.gradeComponents.listByCourse(course.id);
    expect(rows.map((r) => r.kind)).toEqual(['final', 'makeup']);
  });

  it('Bütünleme girilince Final kartı "(Yerine bütünleme geçerli)" ile işaretlenir', async () => {
    const { course, wrapper, add } = await setupGradingHarness();
    await add('Vize', 'regular', 40, 55);
    await add('Final', 'final', 60, 40);
    await add('Bütünleme', 'makeup', 0, 70);
    await render(<GradingSection courseId={course.id} />, { wrapper });
    expect(await screen.findAllByText('(Yerine bütünleme geçerli)')).toHaveLength(1);
  });
});
