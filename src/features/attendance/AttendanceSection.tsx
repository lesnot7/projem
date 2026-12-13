import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { AbsenceList } from './AbsenceList';
import { AddAbsenceForm } from './AddAbsenceForm';
import { AttendanceSummaryCard } from './AttendanceSummaryCard';
import { useAttendance } from './useAttendance';

/** Ders detayındaki devamsızlık bölümü: özet + kayıtlar + ekleme formu. */
export function AttendanceSection({ courseId, now }: { courseId: string; now?: () => Date }) {
  const att = useAttendance(courseId);
  const { refresh } = att;

  useFocusEffect(
    useCallback(() => {
      void refresh(); // ders formunda saat/limit değiştiyse güncel hesap
    }, [refresh]),
  );

  if (att.loading) return <ActivityIndicator />;
  if (!att.result) return <Text style={styles.error}>{att.error ?? 'Devamsızlık yüklenemedi.'}</Text>;
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Devamsızlık</Text>
      <AttendanceSummaryCard result={att.result} />
      {att.error ? <Text style={styles.error}>{att.error}</Text> : null}
      <AbsenceList absences={att.absences} onDelete={(id) => void att.remove(id)} />
      <AddAbsenceForm allowed={att.allowed} onSubmit={att.add} now={now} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  title: { fontSize: 13, fontWeight: '700', color: '#6b7280', textTransform: 'uppercase' },
  error: { color: '#dc2626' },
});
