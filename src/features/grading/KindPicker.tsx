import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COMPONENT_KINDS, type ComponentKind } from '@/core/grading';
import { KIND_LABEL } from './kindLabel';

interface Props {
  value: ComponentKind;
  /** Kapalı (seçilemez) türler `false`. */
  enabled: Record<ComponentKind, boolean>;
  onChange: (kind: ComponentKind) => void;
}

/** Yalnızca ekleme ekranında: tür seçimi. Kapalı seçenekler devre dışı görünür. */
export function KindPicker({ value, enabled, onChange }: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>Tür</Text>
      <View style={styles.row}>
        {COMPONENT_KINDS.map((kind) => {
          const disabled = !enabled[kind];
          const selected = value === kind;
          return (
            <Pressable
              key={kind}
              accessibilityRole="radio"
              accessibilityLabel={KIND_LABEL[kind]}
              accessibilityState={{ selected, disabled }}
              disabled={disabled}
              onPress={() => onChange(kind)}
              style={[styles.chip, selected ? styles.selected : null, disabled ? styles.disabled : null]}
            >
              <Text style={[styles.text, selected ? styles.textSelected : null]}>{KIND_LABEL[kind]}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 14 },
  label: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 4 },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1, borderColor: '#d1d5db' },
  selected: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  disabled: { opacity: 0.4 },
  text: { fontSize: 15, color: '#374151' },
  textSelected: { color: '#ffffff', fontWeight: '600' },
});
