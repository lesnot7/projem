import { StyleSheet, Text, View } from 'react-native';

import {
  averageText,
  statusLabel,
  targetLines,
  warningMessage,
  type GradeResult,
  type GradeStatus,
} from '@/core/grading';

const STATUS_COLOR: Record<GradeStatus, string> = {
  pass: '#15803d',
  fail: '#b91c1c',
  pending: '#6b7280',
};

/** Sonuç özeti: ortalama, durum, "en az X almalısın" satırları ve uyarılar. Hesap `core/grading`'de. */
export function GradeSummaryCard({ result, hasComponents }: { result: GradeResult; hasComponents: boolean }) {
  if (!hasComponents) {
    return (
      <View style={styles.card}>
        <Text style={styles.title}>Sonuç</Text>
        <Text style={styles.info}>Sonucu görmek için not bileşeni ekle.</Text>
      </View>
    );
  }
  const lines = targetLines(result);
  return (
    <View style={styles.card} accessibilityLabel="Sonuç özeti">
      <Text style={styles.title}>Sonuç</Text>
      <View style={styles.row}>
        <Text style={styles.average}>Ortalama: {averageText(result)}</Text>
        <Text style={[styles.status, { color: STATUS_COLOR[result.status] }]}>
          {statusLabel(result.status)}
        </Text>
      </View>
      {lines.map((line) => (
        <Text key={line} style={styles.target}>
          {line}
        </Text>
      ))}
      {result.warnings.map((w) => (
        <Text key={`${w.code}:${w.exam ?? ''}`} style={styles.warning}>
          {warningMessage(w)}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#ffffff', borderRadius: 12, borderWidth: 1, borderColor: '#e5e7eb', padding: 14, gap: 6 },
  title: { fontSize: 13, fontWeight: '700', color: '#6b7280', textTransform: 'uppercase' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  average: { fontSize: 18, fontWeight: '700', color: '#111827' },
  status: { fontSize: 16, fontWeight: '700' },
  target: { fontSize: 15, color: '#1f2937' },
  warning: { fontSize: 13, color: '#92400e' },
  info: { fontSize: 14, color: '#6b7280' },
});
