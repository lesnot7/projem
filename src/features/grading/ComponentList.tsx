import { StyleSheet, Text, View } from 'react-native';

import type { ComponentKind } from '@/core/grading';
import { formatNumber } from '@/core/numbers/formatNumber';
import type { GradeComponent } from '@/types/entities';
import { AddComponentButton } from './AddComponentButton';
import { ComponentCard } from './ComponentCard';

interface Props {
  components: GradeComponent[];
  /** Bütünleme notu girildiği için hesapta geçersiz kalan Final'in id'si (`core/grading/replacedFinalId`). */
  replacedFinalId?: string | null;
  /** Yeni eklenen kartın id'si: ad alanına odaklanır. */
  focusId?: string | null;
  error?: string | null;
  onSaved: () => void;
  onDelete: (id: string) => void;
  onAdd: (kind: ComponentKind) => void;
}

/** Dersin not bileşenleri: satır içi düzenlenebilir kartlar + toplam ağırlık + ekleme. */
export function ComponentList({
  components,
  replacedFinalId = null,
  focusId = null,
  error = null,
  onSaved,
  onDelete,
  onAdd,
}: Props) {
  const total = components.reduce((sum, c) => sum + (c.kind === 'makeup' ? 0 : c.weight), 0);

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Sınavlar ve notlar</Text>
      {components.length === 0 ? <Text style={styles.meta}>Henüz sınav / ödev eklenmedi.</Text> : null}
      {components.map((c) => (
        <ComponentCard
          key={c.id}
          component={c}
          all={components}
          replaced={c.id === replacedFinalId}
          autoFocus={c.id === focusId}
          onSaved={onSaved}
          onDelete={onDelete}
        />
      ))}
      {components.length > 0 ? <Text style={styles.meta}>Toplam ağırlık %{formatNumber(total)}</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <AddComponentButton components={components} onAdd={onAdd} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  title: { fontSize: 13, fontWeight: '700', color: '#6b7280', textTransform: 'uppercase' },
  meta: { fontSize: 13, color: '#6b7280' },
  error: { color: '#dc2626', fontSize: 13 },
});
