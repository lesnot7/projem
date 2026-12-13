import { fireEvent, render, screen } from '@testing-library/react-native';

import { ComponentList } from '../ComponentList';
import { GradingSection } from '../GradingSection';
import { setupGradingHarness } from '../testUtils/testHarness';

jest.mock('expo-router', () => jest.requireActual('../../shared/testUtils/mockExpoRouter').createExpoRouterMock());
const { __router: router } = jest.requireMock('expo-router');

beforeEach(() => jest.clearAllMocks());

describe('ComponentList', () => {
  it('boşken boş durum gösterir; "Bileşen ekle" yeni forma götürür', async () => {
    await render(<ComponentList courseId="c1" components={[]} />);
    expect(screen.getByText('Henüz bileşen eklenmedi.')).toBeTruthy();
    expect(screen.queryByText(/Toplam ağırlık/)).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Bileşen ekle' }));
    expect(router.push).toHaveBeenCalledWith('/course/c1/component/new');
  });

  it('satırları tür, ağırlık ve not ile gösterir; makeup ağırlığı toplama girmez', async () => {
    const { course, wrapper, add } = await setupGradingHarness();
    await add('Vize', 'regular', 40, 55.5);
    await add('Final', 'final', 60, null);
    const makeup = await add('Bütünleme', 'makeup', 0, 0);
    await render(<GradingSection courseId={course.id} />, { wrapper });

    expect(await screen.findByText('Normal · Ağırlık %40')).toBeTruthy();
    expect(screen.getByText('55,5')).toBeTruthy(); // ondalık virgül
    expect(screen.getByText('Girilmedi')).toBeTruthy(); // null
    expect(screen.getByText('0')).toBeTruthy(); // sıfır not null ile karışmaz
    expect(screen.getByText(/Bütünleme · Ağırlık yok/)).toBeTruthy();
    expect(screen.getByText('Toplam ağırlık %100')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Bütünleme' }));
    expect(router.push).toHaveBeenCalledWith(`/course/${course.id}/component/${makeup.id}`);
  });
});
