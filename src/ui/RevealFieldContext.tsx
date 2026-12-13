import { createContext, useCallback, useContext, useState, type ComponentRef, type ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

export type RevealNode = ComponentRef<typeof View>;

interface Reveal {
  focusField: (node: RevealNode | null) => void;
  blurField: (node: RevealNode | null) => void;
}

const RevealContext = createContext<Reveal | null>(null);

/** ScrollView sahibi (ör. ders detayı) sağlar; içerideki özellikler `useRevealField` ile bağlanır. */
export function RevealProvider({ value, children }: { value: Reveal; children: ReactNode }) {
  return <RevealContext.Provider value={value}>{children}</RevealContext.Provider>;
}

interface FieldHandlers {
  onFocus: () => void;
  onBlur: () => void;
}

/**
 * Giriş alanını saran `View`: odak/bırakma olaylarını ScrollView sahibine bildirir.
 * Girdiye `onFocus`/`onBlur` render-prop ile verilir. Sağlayıcı yoksa (form ekranları,
 * testler) hiçbir şey yapmaz.
 */
export function RevealField({
  style,
  children,
}: {
  style?: StyleProp<ViewStyle>;
  children: (handlers: FieldHandlers) => ReactNode;
}) {
  const ctx = useContext(RevealContext);
  const [node, setNode] = useState<RevealNode | null>(null);
  const onFocus = useCallback(() => ctx?.focusField(node), [ctx, node]);
  const onBlur = useCallback(() => ctx?.blurField(node), [ctx, node]);
  return (
    <View ref={setNode} style={style}>
      {children({ onFocus, onBlur })}
    </View>
  );
}
