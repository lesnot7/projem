import { act, renderHook } from '@testing-library/react-native';
import { Keyboard } from 'react-native';

import { useScrollIntoView } from '../useScrollIntoView';

const layout = (y: number, height: number) => ({ nativeEvent: { layout: { x: 0, y, width: 300, height } } });
const scrolled = (y: number) => ({ nativeEvent: { contentOffset: { x: 0, y } } }) as never;

async function setup(options?: { keyboardOverlapsContent?: boolean }) {
  const { result } = await renderHook(() => useScrollIntoView(options));
  const scrollTo = jest.fn();
  (result.current.scrollRef as { current: unknown }).current = { scrollTo };
  const h = result.current;
  h.groupProps.onLayout(layout(16, 1000) as never);
  h.scrollViewProps.onLayout(layout(0, 600) as never);
  h.field('a').onLayout(layout(0, 80) as never); // içerik y: 16..96
  h.field('b').onLayout(layout(500, 80) as never); // içerik y: 516..596
  return { h, scrollTo };
}

describe('useScrollIntoView', () => {
  it('görünür alandaki alana odaklanınca kaydırmaz', async () => {
    const { h, scrollTo } = await setup();
    h.field('a').onFocus();
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('klavye zaten açıkken (küçülmüş görünür alan) odakta anında kaydırır', async () => {
    const { h, scrollTo } = await setup();
    h.scrollViewProps.onLayout(layout(0, 300) as never); // KAV küçülttü, odak yok → kaydırma yok
    expect(scrollTo).not.toHaveBeenCalled();
    h.field('b').onFocus();
    // alt = 596 + 16 = 612; hedef = 612 - 300
    expect(scrollTo).toHaveBeenCalledWith({ y: 312, animated: true });
  });

  it('klavye yeni açılıyorsa görünür yükseklik değişince hedefi günceller', async () => {
    const { h, scrollTo } = await setup();
    h.field('b').onFocus(); // 612 > 600: önce küçük bir kaydırma
    expect(scrollTo).toHaveBeenLastCalledWith({ y: 12, animated: true });
    h.scrollViewProps.onScroll(scrolled(12));
    h.scrollViewProps.onLayout(layout(0, 300) as never);
    expect(scrollTo).toHaveBeenLastCalledWith({ y: 312, animated: true });
  });

  it('odak kalkınca yükseklik değişimi kaydırma yapmaz', async () => {
    const { h, scrollTo } = await setup();
    h.field('b').onFocus();
    h.field('b').onBlur();
    scrollTo.mockClear();
    h.scrollViewProps.onLayout(layout(0, 200) as never);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('geçerli konumdaysa gereksiz scrollTo çağırmaz', async () => {
    const { h, scrollTo } = await setup();
    h.scrollViewProps.onScroll(scrolled(400));
    h.field('b').onFocus();
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('klavyenin görünür alanı kapattığı platformda klavye yüksekliğini düşer', async () => {
    let onShow: (e: unknown) => void = () => {};
    const spy = jest.spyOn(Keyboard, 'addListener').mockImplementation(((name: string, cb: never) => {
      if (name === 'keyboardDidShow') onShow = cb;
      return { remove: jest.fn() };
    }) as never);
    const { h, scrollTo } = await setup({ keyboardOverlapsContent: true });
    h.field('b').onFocus();
    scrollTo.mockClear();
    await act(async () => onShow({ endCoordinates: { height: 300 } }));
    // görünür = 600 - 300 = 300; hedef = 612 - 300
    expect(scrollTo).toHaveBeenCalledWith({ y: 312, animated: true });
    spy.mockRestore();
  });
});
