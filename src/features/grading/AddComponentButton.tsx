import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { availableKinds, COMPONENT_KINDS, type ComponentKind } from '@/core/grading';
import { Button } from '@/ui/Button';
import type { GradeComponent } from '@/types/entities';
import { KIND_LABEL } from './kindLabel';

/**
 * `+ Sınav ekle`: yalnızca Normal eklenebiliyorsa doğrudan ekler; Final/Bütünleme de
 * seçilebiliyorsa önce tür seçtirir (tür sonradan değişmez).
 */
export function AddComponentButton({
  components,
  onAdd,
}: {
  components: readonly GradeComponent[];
  onAdd: (kind: ComponentKind) => void;
}) {
  const [open, setOpen] = useState(false);
  const enabled = availableKinds(components);
  const choices = COMPONENT_KINDS.filter((k) => enabled[k]);

  const pick = (kind: ComponentKind) => {
    setOpen(false);
    onAdd(kind);
  };

  if (!open) {
    return <Button title="+ Sınav ekle" onPress={() => (choices.length > 1 ? setOpen(true) : pick('regular'))} />;
  }
  return (
    <View style={styles.row} accessibilityRole="menu">
      {choices.map((kind) => (
        <Pressable
          key={kind}
          accessibilityRole="button"
          accessibilityLabel={`${KIND_LABEL[kind]} ekle`}
          onPress={() => pick(kind)}
          style={styles.chip}
        >
          <Text style={styles.text}>{KIND_LABEL[kind]}</Text>
        </Pressable>
      ))}
      <Pressable accessibilityRole="button" onPress={() => setOpen(false)} style={styles.chip}>
        <Text style={styles.cancel}>İptal</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: { paddingVertical: 12, paddingHorizontal: 16, borderRadius: 8, borderWidth: 1, borderColor: '#2563eb' },
  text: { fontSize: 15, color: '#2563eb', fontWeight: '600' },
  cancel: { fontSize: 15, color: '#6b7280' },
});
