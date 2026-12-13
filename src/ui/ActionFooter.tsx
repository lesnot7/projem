import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useBottomInset } from './useBottomInset';

/** Alt çubukta güvenli alan dışında bırakılan en az boşluk (dp). */
export const FOOTER_MIN_PADDING = 12;

/**
 * Kaydırılan alanın dışında, ekranın altına sabit eylem çubuğu. Alt boşluk
 * `max(güvenli alan, 12)` olur; butonlar gezinti çubuğuna yapışmaz/kesilmez.
 */
export function ActionFooter({ children }: { children: ReactNode }) {
  const bottomInset = useBottomInset();
  return (
    <View
      testID="action-footer"
      style={[styles.bar, { paddingBottom: Math.max(bottomInset, FOOTER_MIN_PADDING) }]}
    >
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: '#ffffff',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#d1d5db',
    paddingTop: 12,
    paddingHorizontal: 16,
  },
  content: { width: '100%', maxWidth: 900, alignSelf: 'center', gap: 12 },
});
