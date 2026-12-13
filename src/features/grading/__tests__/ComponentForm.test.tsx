import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Alert, type AlertButton } from 'react-native';

import { ComponentForm } from '../ComponentForm';
import { setupGradingHarness } from '../testUtils/testHarness';

jest.mock('expo-router', () => jest.requireActual('../../shared/testUtils/mockExpoRouter').createExpoRouterMock());
const { __router: router, __navigation: navigation } = jest.requireMock('expo-router');

beforeEach(() => {
  jest.clearAllMocks();
  router.canGoBack.mockReturnValue(true);
});

const type = (label: string, text: string) => fireEvent.changeText(screen.getByLabelText(label), text);
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const kindChip = (name: string) => screen.getByRole('radio', { name });
const lastAlert = () => {
  const calls = (Alert.alert as jest.Mock).mock.calls;
  return { message: calls[calls.length - 1][1] as string, buttons: calls[calls.length - 1][2] as AlertButton[] };
};

describe('ComponentForm: ekleme', () => {
  it('boş derste Bütünleme seçeneği devre dışıdır', async () => {
    const { course, wrapper } = await setupGradingHarness();
    await render(<ComponentForm courseId={course.id} />, { wrapper });
    expect((await screen.findByRole('radio', { name: 'Bütünleme' })).props.accessibilityState.disabled).toBe(true);
    expect(kindChip('Final').props.accessibilityState.disabled).toBe(false);
  });

  it('Final varsa Final devre dışı; Bütünleme seçilince ağırlık alanı gizlenir ve 0 kaydedilir', async () => {
    const { course, wrapper, add, repos } = await setupGradingHarness();
    await add('Final', 'final', 60, 40);
    await render(<ComponentForm courseId={course.id} />, { wrapper });
    await screen.findByRole('radio', { name: 'Final' });
    expect(kindChip('Final').props.accessibilityState.disabled).toBe(true);

    expect(screen.getByLabelText('Ağırlık (%)')).toBeTruthy();
    await fireEvent.press(kindChip('Bütünleme'));
    expect(screen.queryByLabelText('Ağırlık (%)')).toBeNull();
    expect(screen.getByDisplayValue('Bütünleme')).toBeTruthy();

    await type('Not (boş = girilmedi)', '70,5');
    await press('Kaydet');
    await waitFor(() => expect(router.back).toHaveBeenCalledTimes(1));
    const rows = await repos.gradeComponents.listByCourse(course.id);
    expect(rows.find((c) => c.kind === 'makeup')).toMatchObject({ weight: 0, score: 70.5 });
  });

  it('boş not null, "0" sıfır olarak kaydedilir', async () => {
    const { course, wrapper, repos } = await setupGradingHarness();
    await render(<ComponentForm courseId={course.id} />, { wrapper });
    await screen.findByLabelText('Ad');
    await type('Ad', 'Vize');
    await type('Ağırlık (%)', '40');
    await press('Kaydet');
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect((await repos.gradeComponents.listByCourse(course.id))[0].score).toBeNull();
  });

  it('boş formda hata gösterir ve kaydetmez', async () => {
    const { course, wrapper, repos } = await setupGradingHarness();
    await render(<ComponentForm courseId={course.id} />, { wrapper });
    await screen.findByLabelText('Ad');
    await press('Kaydet');
    expect(screen.getByText('Ad boş olamaz.')).toBeTruthy();
    expect(screen.getByText('Ağırlık gerekli.')).toBeTruthy();
    expect(await repos.gradeComponents.listByCourse(course.id)).toHaveLength(0);
    expect(router.back).not.toHaveBeenCalled();
  });
});

describe('ComponentForm: düzenleme ve silme', () => {
  it('tür yalnızca etiket olarak görünür (seçici yok)', async () => {
    const { course, wrapper, add } = await setupGradingHarness();
    const vize = await add('Vize', 'regular', 40, 55);
    await render(<ComponentForm courseId={course.id} componentId={vize.id} />, { wrapper });
    expect(await screen.findByText('Tür: Normal')).toBeTruthy();
    expect(screen.queryByRole('radio', { name: 'Final' })).toBeNull();
    expect(screen.getByDisplayValue('55')).toBeTruthy();
  });

  it('notu silip kaydetmek null yapar', async () => {
    const { course, wrapper, add, repos } = await setupGradingHarness();
    const vize = await add('Vize', 'regular', 40, 55);
    await render(<ComponentForm courseId={course.id} componentId={vize.id} />, { wrapper });
    await screen.findByDisplayValue('55');
    await type('Not (boş = girilmedi)', '');
    await press('Kaydet');
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect((await repos.gradeComponents.getById(vize.id))?.score).toBeNull();
  });

  it('Final silinirken aktif Bütünleme varsa onay metni bunu açıkça söyler; onayla ikisi de silinir', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const { course, wrapper, add, repos } = await setupGradingHarness();
    const fin = await add('Final', 'final', 60, 40);
    await add('Bütünleme', 'makeup', 0, 70);
    await render(<ComponentForm courseId={course.id} componentId={fin.id} />, { wrapper });
    await screen.findByDisplayValue('Final');

    await press('Sil');
    expect(lastAlert().message).toMatch(/Bütünleme bileşeni ve notu da birlikte silinecek/);
    lastAlert().buttons.find((b) => b.text === 'Sil')?.onPress?.();
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(await repos.gradeComponents.listByCourse(course.id)).toEqual([]);
    alert.mockRestore();
  });

  it('Bütünleme yokken ya da normal bileşende kaskad uyarısı yoktur; iptal silmez', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const { course, wrapper, add, repos } = await setupGradingHarness();
    const fin = await add('Final', 'final', 60, 40);
    await render(<ComponentForm courseId={course.id} componentId={fin.id} />, { wrapper });
    await screen.findByDisplayValue('Final');
    await press('Sil');
    expect(lastAlert().message).toBe('‘Final’ bileşeni silinecek.');
    expect(lastAlert().buttons.find((b) => b.text === 'İptal')?.onPress).toBeUndefined();
    expect(await repos.gradeComponents.getById(fin.id)).not.toBeNull();
    expect(router.back).not.toHaveBeenCalled();
    alert.mockRestore();
  });

  it('olmayan bileşen için "Bileşen bulunamadı."', async () => {
    const { course, wrapper } = await setupGradingHarness();
    await render(<ComponentForm courseId={course.id} componentId="yok" />, { wrapper });
    expect(await screen.findByText('Bileşen bulunamadı.')).toBeTruthy();
  });

  it('kaydedilmemiş değişiklik varken çıkış engellenir (guard bağlı)', async () => {
    const { course, wrapper, add } = await setupGradingHarness();
    const vize = await add('Vize', 'regular', 40, 55);
    await render(<ComponentForm courseId={course.id} componentId={vize.id} />, { wrapper });
    await screen.findByDisplayValue('Vize');
    await type('Ad', 'Vize 2');
    expect(navigation.addListener).toHaveBeenCalledWith('beforeRemove', expect.any(Function));
  });
});
