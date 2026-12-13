import { Pressable, StyleSheet, Text } from 'react-native';

import { formatNumber } from '@/core/numbers/formatNumber';
import type { Course } from '@/types/entities';

export function CourseCard({ course, onPress }: { course: Course; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={course.name}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed ? styles.pressed : null]}
    >
      <Text style={styles.name}>{course.name}</Text>
      {course.term ? <Text style={styles.meta}>{course.term}</Text> : null}
      <Text style={styles.meta}>
        Haftalık {formatNumber(course.weeklyHours)} saat · Devamsızlık %
        {formatNumber(course.absenceLimitPercent)} · Geçme {formatNumber(course.passingGrade)}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 14,
    gap: 4,
  },
  pressed: { opacity: 0.8 },
  name: { fontSize: 17, fontWeight: '700', color: '#111827' },
  meta: { fontSize: 13, color: '#6b7280' },
});
