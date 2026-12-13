import { fireEvent, render, renderHook, screen } from '@testing-library/react-native';
import * as ReactNative from 'react-native';

import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { ActionFooter } from '../ActionFooter';
import { Button } from '../Button';
import { TextField } from '../TextField';
import { columnsForWidth } from '../columnsForWidth';
import { useResponsiveLayout } from '../useResponsiveLayout';

describe('columnsForWidth', () => {
  it.each([
    [320, 1],
    [599, 1],
    [599.9, 1],
    [600, 2],
    [768, 2],
    [1280, 2],
  ])('%p dp → %p sütun', (width, columns) => {
    expect(columnsForWidth(width)).toBe(columns);
  });

  it.each([0, -10, NaN, Infinity])('geçersiz genişlik %p → 1 sütun', (width) => {
    expect(columnsForWidth(width)).toBe(1);
  });
});

describe('useResponsiveLayout', () => {
  const original = ReactNative.Dimensions.get('window');
  afterEach(() => ReactNative.Dimensions.set({ window: original }));

  async function withWidth(width: number) {
    ReactNative.Dimensions.set({ window: { width, height: 800, scale: 2, fontScale: 1 } });
    const { result } = await renderHook(() => useResponsiveLayout());
    return result.current;
  }

  it('telefon genişliğinde tek sütun', async () => {
    expect(await withWidth(390)).toEqual({ width: 390, columns: 1, isTablet: false });
  });

  it('tablet genişliğinde çift sütun', async () => {
    expect(await withWidth(820)).toEqual({ width: 820, columns: 2, isTablet: true });
  });
});

describe('Button', () => {
  it('basınca onPress çağrılır', async () => {
    const onPress = jest.fn();
    await render(<Button title="Kaydet" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Kaydet' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('disabled iken onPress çağrılmaz', async () => {
    const onPress = jest.fn();
    await render(<Button title="Kaydet" onPress={onPress} disabled />);
    await fireEvent.press(screen.getByText('Kaydet'));
    expect(onPress).not.toHaveBeenCalled();
  });
});

describe('ActionFooter', () => {
  const bottomPadding = () =>
    ReactNative.StyleSheet.flatten(screen.getByTestId('action-footer').props.style).paddingBottom;
  const withInset = (bottom: number) => (
    <SafeAreaInsetsContext.Provider value={{ top: 0, left: 0, right: 0, bottom }}>
      <ActionFooter>
        <Button title="Kaydet" onPress={() => {}} />
      </ActionFooter>
    </SafeAreaInsetsContext.Provider>
  );

  it('çocukları gösterir', async () => {
    await render(withInset(0));
    expect(screen.getByRole('button', { name: 'Kaydet' })).toBeTruthy();
  });

  it('güvenli alan yokken en az 12 dp alt boşluk bırakır', async () => {
    await render(<ActionFooter><Button title="Kaydet" onPress={() => {}} /></ActionFooter>);
    expect(bottomPadding()).toBe(12);
  });

  it('küçük güvenli alanda 12 dp, büyükte güvenli alan kadar boşluk bırakır', async () => {
    const { rerender } = await render(withInset(4));
    expect(bottomPadding()).toBe(12);
    await rerender(withInset(34));
    expect(bottomPadding()).toBe(34);
  });
});

describe('TextField', () => {
  it('etiketi gösterir ve değişikliği iletir', async () => {
    const onChangeText = jest.fn();
    await render(<TextField label="Ders adı" value="" onChangeText={onChangeText} />);
    expect(screen.getByText('Ders adı')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Ders adı'), 'Fizik');
    expect(onChangeText).toHaveBeenCalledWith('Fizik');
  });

  it('hata varsa mesajı gösterir, yoksa göstermez', async () => {
    const { rerender } = await render(
      <TextField label="Ders adı" value="" onChangeText={() => {}} error="Ders adı boş olamaz." />,
    );
    expect(screen.getByText('Ders adı boş olamaz.')).toBeTruthy();

    await rerender(<TextField label="Ders adı" value="x" onChangeText={() => {}} />);
    expect(screen.queryByText('Ders adı boş olamaz.')).toBeNull();
  });
});
