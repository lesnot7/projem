import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  Keyboard,
  Platform,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
} from 'react-native';

import type { RevealNode } from './RevealFieldContext';
import { scrollTargetY } from './scrollTargetY';

/**
 * Derin iç içe yerleşimde (ScrollView > bölüm > liste > kart > alan) odaktaki alanı klavyenin
 * üstünde tutar. `onLayout` yalnızca üst ebeveyne göre `y` verdiğinden konum toplanmaz;
 * alanın ve ScrollView'ın pencere koordinatı (`measureInWindow`) ölçülüp farkı alınır.
 * Şu durumlarda yeniden ölçülür: odak, klavye açılışı, görünür alan değişimi, içerik boyu
 * değişimi (yeni kart yerleşince). `keyboardInset`: klavye içeriği örtüyorsa (iOS) alt boşluk.
 */
export function useRevealFocused(options: { keyboardOverlapsContent?: boolean } = {}) {
  const overlaps = options.keyboardOverlapsContent ?? Platform.OS === 'ios';
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrollY = useRef(0);
  const viewport = useRef(0);
  const keyboard = useRef(0);
  const target = useRef<RevealNode | null>(null);
  const [keyboardInset, setKeyboardInset] = useState(0);

  const reveal = useCallback(() => {
    const node = target.current;
    const sv = scrollRef.current;
    if (!node || !sv) return;
    sv.measureInWindow((_x, svTop) => {
      node.measureInWindow((_fx, fy, _w, h) => {
        const top = fy - svTop + scrollY.current; // alanın içerik içindeki konumu
        const y = scrollTargetY({
          fieldTop: top,
          fieldBottom: top + h,
          scrollY: scrollY.current,
          viewportHeight: viewport.current - (overlaps ? keyboard.current : 0),
        });
        if (y !== scrollY.current) sv.scrollTo({ y, animated: true });
      });
    });
  }, [overlaps]);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (e) => {
      keyboard.current = e.endCoordinates.height;
      if (overlaps) setKeyboardInset(keyboard.current);
      reveal();
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => {
      keyboard.current = 0;
      setKeyboardInset(0);
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, [reveal, overlaps]);

  const scrollViewProps = {
    onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollY.current = e.nativeEvent.contentOffset.y;
    },
    scrollEventThrottle: 16,
    onLayout: (e: LayoutChangeEvent) => {
      viewport.current = e.nativeEvent.layout.height;
      reveal();
    },
    onContentSizeChange: reveal,
  };

  /** Odak alanını (veya sarmalayıcısını) kaydeder; yalnızca aynı düğüm bırakabilir. */
  const focusField = useCallback(
    (node: RevealNode | null) => {
      target.current = node;
      reveal();
    },
    [reveal],
  );
  const blurField = useCallback((node: RevealNode | null) => {
    if (target.current === node) target.current = null;
  }, []);

  return { scrollRef, scrollViewProps, keyboardInset, focusField, blurField };
}
