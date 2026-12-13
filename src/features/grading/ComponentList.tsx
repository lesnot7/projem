import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatNumber } from '@/core/numbers/formatNumber';
import { Button } from '@/ui/Button';
import type { GradeComponent } from '@/types/entities';
import { KIND_LABEL } from './kindLabel';

function weightText(c: GradeComponent): string {
  return c.kind === 'makeup' ? 'Ağırlık yok (Final’in yerine geçer)' : `Ağırlık %${formatNumber(c.weight)}`;
}

/** Dersin not bileşenleri. Satıra dokununca düzenleme, düğme ile ekleme ekranı açılır. */
export function ComponentList({ courseId, components }: { courseId: string; components: GradeComponent[] }) {
  const router = useRouter();
  const total = components.reduce((sum, c) => sum + (c.kind === 'makeup' ? 0 : c.weight), 0);

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Not bileşenleri</Text>
      {components.length === 0 ? <Text style={styles.empty}>Henüz bileşen eklenmedi.</Text> : null}
      {components.map((c) => (
        <Pressable
          key={c.id}
          accessibilityRole="button"
          accessibilityLabel={c.name}
          onPress={() => router.push(`/course/${courseId}/component/${c.id}`)}
          style={({ pressed }) => [styles.row, pressed ? styles.pressed : null]}
        >
          <View style={styles.flex}>
            <Text style={styles.name}>{c.name}</Text>
            <Text style={styles.meta}>
              {KIND_LABEL[c.kind]} · {weightText(c)}
            </Text>
          </View>
          <Text style={styles.score}>{c.score === null ? 'Girilmedi' : formatNumber(c.score)}</Text>
        </Pressable>
      ))}
      {components.length > 0 ? <Text style={styles.meta}>Toplam ağırlık %{formatNumber(total)}</Text> : null}
      <Button title="Bileşen ekle" onPress={() => router.push(`/course/${courseId}/component/new`)} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  title: { fontSize: 13, fontWeight: '700', color: '#6b7280', textTransform: 'uppercase' },
  empty: { fontSize: 14, color: '#6b7280' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 12,
  },
  pressed: { opacity: 0.8 },
  flex: { flex: 1 },
  name: { fontSize: 16, fontWeight: '600', color: '#111827' },
  meta: { fontSize: 13, color: '#6b7280' },
  score: { fontSize: 16, fontWeight: '700', color: '#1f2937' },
});
