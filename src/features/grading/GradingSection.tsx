import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { replacedFinalId } from '@/core/grading';
import { ComponentList } from './ComponentList';
import { GradeSummaryCard } from './GradeSummaryCard';
import { toGradingComponent } from './toGradingComponent';
import { useGrading } from './useGrading';

/** Ders detayındaki not bölümü: sonuç özeti + bileşen listesi. */
export function GradingSection({ courseId }: { courseId: string }) {
  const { components, result, loading, error, refresh } = useGrading(courseId);

  // Bileşen formundan dönünce sonuç güncellensin.
  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  if (loading) return <ActivityIndicator />;
  if (error || !result) {
    return <Text style={styles.error}>{error ?? 'Notlar yüklenemedi.'}</Text>;
  }
  return (
    <View style={styles.wrap}>
      <GradeSummaryCard result={result} hasComponents={components.length > 0} />
      <ComponentList
        courseId={courseId}
        components={components}
        replacedFinalId={replacedFinalId(components.map(toGradingComponent))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 16 },
  error: { color: '#dc2626' },
});
