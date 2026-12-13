import { useCallback, useEffect, useRef, type ComponentRef } from 'react';
import {
  Keyboard,
  Platform,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
} from 'react-native';

import { scrollTargetY } from './scrollTargetY';

interface Box {
  y: number;
  height: number;
}

/**
 * Odaktaki alanı klavyenin üstünde tutar (saf RN). Android'de `KeyboardAvoidingView`
 * görünür alanı küçültür; iOS'ta (KAV kapalı) klavye yüksekliği görünür alandan düşülür.
 * - Klavye zaten açıkken başka alana odaklanınca mevcut yükseklikle hemen kaydırır.
 * - Klavye yeni açılıyorsa görünür yükseklik değişince hedefi günceller.
 */
export function useScrollIntoView(options: { keyboardOverlapsContent?: boolean } = {}) {
  const overlaps = options.keyboardOverlapsContent ?? Platform.OS === 'ios';
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrollY = useRef(0);
  const viewport = useRef(0);
  const keyboard = useRef(0);
  const groupY = useRef(0);
  const boxes = useRef(new Map<string, Box>());
  const focused = useRef<string | null>(null);

  const reveal = useCallback(() => {
    const box = focused.current ? boxes.current.get(focused.current) : undefined;
    if (!box) return;
    const top = groupY.current + box.y;
    const y = scrollTargetY({
      fieldTop: top,
      fieldBottom: top + box.height,
      scrollY: scrollY.current,
      viewportHeight: viewport.current - (overlaps ? keyboard.current : 0),
    });
    if (y !== scrollY.current) scrollRef.current?.scrollTo({ y, animated: true });
  }, [overlaps]);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (e) => {
      keyboard.current = e.endCoordinates.height;
      reveal();
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => {
      keyboard.current = 0;
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, [reveal]);

  const scrollViewProps = {
    onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollY.current = e.nativeEvent.contentOffset.y;
    },
    scrollEventThrottle: 16,
    onLayout: (e: LayoutChangeEvent) => {
      viewport.current = e.nativeEvent.layout.height;
      reveal(); // KAV görünür alanı küçülttü/büyüttü
    },
  };

  /** Alanları saran kapsayıcının içerik içindeki konumu (alan `y`'leri ona göreli). */
  const groupProps = {
    onLayout: (e: LayoutChangeEvent) => {
      groupY.current = e.nativeEvent.layout.y;
    },
  };

  /** `onLayout` alan kapsayıcısına, `onFocus`/`onBlur` girdiye bağlanır. */
  const field = (key: string) => ({
    onLayout: (e: LayoutChangeEvent) => {
      const { y, height } = e.nativeEvent.layout;
      boxes.current.set(key, { y, height });
    },
    onFocus: () => {
      focused.current = key;
      reveal();
    },
    onBlur: () => {
      if (focused.current === key) focused.current = null;
    },
  });

  return { scrollRef, scrollViewProps, groupProps, field };
}
