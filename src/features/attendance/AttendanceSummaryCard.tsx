import { StyleSheet, Text, View } from 'react-native';

import {
  attendanceStatusLabel,
  typeSummary,
  type AttendanceResult,
  type AttendanceStatus,
} from '@/core/attendance';

const COLORS: Record<AttendanceStatus, { bg: string; fg: string }> = {
  none: { bg: '#f3f4f6', fg: '#4b5563' },
  safe: { bg: '#dcfce7', fg: '#166534' },
  critical: { bg: '#fef3c7', fg: '#92400e' },
  full: { bg: '#ffedd5', fg: '#9a3412' },
  exceeded: { bg: '#fee2e2', fg: '#991b1b' },
};

/** Devamsızlık özeti: genel durum rozeti + teori/uygulama satırları. */
export function AttendanceSummaryCard({ result }: { result: AttendanceResult }) {
  const color = COLORS[result.status];
  const rows = [result.theory, result.practice].filter((t) => t !== null);
  return (
    <View style={styles.card} accessibilityLabel="Devamsızlık özeti">
      <View style={[styles.badge, { backgroundColor: color.bg }]}>
        <Text style={[styles.badgeText, { color: color.fg }]}>{attendanceStatusLabel(result.status)}</Text>
      </View>
      {rows.length === 0 ? (
        <Text style={styles.line}>Bu derste teori veya uygulama saati yok; ders formundan saatleri girin.</Text>
      ) : null}
      {rows.map((t) => (
        <Text key={t.type} style={styles.line}>
          {typeSummary(t)}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#ffffff', borderRadius: 12, borderWidth: 1, borderColor: '#e5e7eb', padding: 12, gap: 6 },
  badge: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4 },
  badgeText: { fontSize: 14, fontWeight: '700', flexShrink: 1 },
  line: { fontSize: 15, color: '#1f2937' },
});
