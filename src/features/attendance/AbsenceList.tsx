import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { formatDay, TYPE_LABEL } from '@/core/attendance';
import { formatNumber } from '@/core/numbers/formatNumber';
import type { Absence } from '@/types/entities';

/** Devamsızlık kayıtları (yeni tarih önce); silme onaylıdır (soft delete). */
export function AbsenceList({ absences, onDelete }: { absences: Absence[]; onDelete: (id: string) => void }) {
  if (absences.length === 0) return <Text style={styles.empty}>Henüz devamsızlık kaydı yok.</Text>;

  const confirm = (a: Absence) =>
    Alert.alert('Kaydı sil', `${formatDay(a.date)} · ${formatNumber(a.hours)} saat ${TYPE_LABEL[a.type]} silinecek.`, [
      { text: 'İptal', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: () => onDelete(a.id) },
    ]);

  return (
    <View style={styles.wrap}>
      {absences.map((a) => (
        <View key={a.id} style={styles.row}>
          <View style={styles.flex}>
            <Text style={styles.main}>
              {formatDay(a.date)} · {formatNumber(a.hours)} saat · {TYPE_LABEL[a.type]}
            </Text>
            {a.note ? <Text style={styles.note}>{a.note}</Text> : null}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${formatDay(a.date)} kaydını sil`}
            onPress={() => confirm(a)}
            hitSlop={8}
            style={styles.delete}
          >
            <Text style={styles.deleteText}>🗑</Text>
          </Pressable>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  empty: { fontSize: 13, color: '#6b7280' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  flex: { flex: 1 },
  main: { fontSize: 15, color: '#111827' },
  note: { fontSize: 13, color: '#6b7280' },
  delete: { padding: 6 },
  deleteText: { fontSize: 20 },
});
