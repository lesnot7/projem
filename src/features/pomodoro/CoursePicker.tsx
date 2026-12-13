import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { CourseOption } from './useCourseOptions';

interface Props {
  options: CourseOption[];
  value: string | null;
  disabled: boolean;
  onChange: (id: string | null) => void;
}

/** Opsiyonel ders etiketi: "Dersiz" veya mevcut derslerden biri. */
export function CoursePicker({ options, value, disabled, onChange }: Props) {
  const items: CourseOption[] = [{ id: '', name: 'Dersiz' }, ...options];
  return (
    <View>
      <Text style={styles.label}>Ders (opsiyonel)</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {items.map((o) => {
          const selected = (value ?? '') === o.id;
          return (
            <Pressable
              key={o.id || 'none'}
              accessibilityRole="radio"
              accessibilityLabel={o.name}
              accessibilityState={{ selected, disabled }}
              disabled={disabled}
              onPress={() => onChange(o.id === '' ? null : o.id)}
              style={[styles.chip, selected ? styles.selected : null, disabled ? styles.disabled : null]}
            >
              <Text style={[styles.text, selected ? styles.textSelected : null]}>{o.name}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 4 },
  row: { gap: 8 },
  chip: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1, borderColor: '#d1d5db' },
  selected: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  disabled: { opacity: 0.5 },
  text: { fontSize: 15, color: '#374151' },
  textSelected: { color: '#ffffff', fontWeight: '600' },
});
