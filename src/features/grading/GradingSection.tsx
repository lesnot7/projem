import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { replacedFinalId } from '@/core/grading';
import { ComponentList } from './ComponentList';
import { GradeSummaryCard } from './GradeSummaryCard';
import { toGradingComponent } from './toGradingComponent';
import { useComponentActions } from './useComponentActions';
import { useGrading } from './useGrading';

/** Ders detayındaki not bölümü: canlı sonuç özeti + satır içi düzenlenebilir sınav kartları. */
export function GradingSection({ courseId }: { courseId: string }) {
  const { components, result, loading, error, refresh } = useGrading(courseId);
  const actions = useComponentActions(courseId, refresh);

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
        components={components}
        replacedFinalId={replacedFinalId(components.map(toGradingComponent))}
        focusId={actions.focusId}
        error={actions.error}
        onSaved={() => void refresh()}
        onDelete={(id) => void actions.remove(id)}
        onAdd={(kind) => void actions.add(kind)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 16 },
  error: { color: '#dc2626' },
});
