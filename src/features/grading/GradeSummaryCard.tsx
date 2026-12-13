import { StyleSheet, Text, View } from 'react-native';

import {
  averageText,
  statusLabel,
  targetLines,
  warningMessage,
  type GradeResult,
  type GradeStatus,
} from '@/core/grading';

/** Rozet renkleri (açık zemin + koyu yazı; anlam yine metinle verilir, yalnızca renge bağlı değil). */
const STATUS_PILL: Record<GradeStatus, { bg: string; fg: string }> = {
  pass: { bg: '#dcfce7', fg: '#166534' },
  fail: { bg: '#fee2e2', fg: '#991b1b' },
  pending: { bg: '#f3f4f6', fg: '#374151' },
};

/** Sonuç özeti: ortalama, durum, "en az X almalısın" satırları ve uyarılar. Hesap `core/grading`'de. */
export function GradeSummaryCard({ result, hasComponents }: { result: GradeResult; hasComponents: boolean }) {
  if (!hasComponents) {
    return (
      <View style={styles.card}>
        <Text style={styles.title}>Sonuç</Text>
        <Text style={styles.info}>Sonucu görmek için sınav / ödev ekle.</Text>
      </View>
    );
  }
  const lines = targetLines(result);
  return (
    <View style={styles.card} accessibilityLabel="Sonuç özeti">
      <Text style={styles.title}>Sonuç</Text>
      <View style={styles.row}>
        <Text style={styles.average}>Ortalama: {averageText(result)}</Text>
        <View style={[styles.pill, { backgroundColor: STATUS_PILL[result.status].bg }]}>
          <Text style={[styles.status, { color: STATUS_PILL[result.status].fg }]}>
            {statusLabel(result.status)}
          </Text>
        </View>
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
  // Uzun metinler ("Henüz belli değil") sığmazsa alt satıra geçer; metinler birbirine yapışmaz.
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 6 },
  average: { fontSize: 18, fontWeight: '700', color: '#111827', flexShrink: 1 },
  pill: { borderRadius: 999, paddingVertical: 4, paddingHorizontal: 12 },
  status: { fontSize: 14, fontWeight: '700' },
  target: { fontSize: 15, color: '#1f2937' },
  warning: { fontSize: 13, color: '#92400e' },
  info: { fontSize: 14, color: '#6b7280' },
});
