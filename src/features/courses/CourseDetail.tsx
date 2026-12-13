import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, type ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { formatNumber } from '@/core/numbers/formatNumber';
import { Button } from '@/ui/Button';
import { RevealProvider } from '@/ui/RevealFieldContext';
import { useBottomInset } from '@/ui/useBottomInset';
import { useRevealFocused } from '@/ui/useRevealFocused';
import { useCourse } from './useCourse';

/**
 * Ders detayı. Not bölümü gibi başka özelliklerin içeriği `children` ile verilir
 * (özellikler birbirini import etmez; birleştirme `app/` rotasında yapılır).
 */
export function CourseDetail({ courseId, children }: { courseId: string; children?: ReactNode }) {
  const router = useRouter();
  const bottomInset = useBottomInset();
  const { scrollRef, scrollViewProps, keyboardInset, focusField, blurField } = useRevealFocused();
  const { course, loading, error, refresh } = useCourse(courseId);

  // Düzenleme ekranından dönünce güncel bilgi gösterilsin.
  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (loading) return <ActivityIndicator style={styles.center} />;
  if (error || !course) {
    return (
      <View style={styles.center}>
        <Text style={styles.message}>{error ?? 'Ders bulunamadı.'}</Text>
        <Button title="Geri dön" variant="secondary" onPress={goBack} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      enabled={Platform.OS === 'android'}
      behavior={Platform.OS === 'android' ? 'height' : undefined}
    >
      <ScrollView
        ref={scrollRef}
        {...scrollViewProps}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: 16 + bottomInset + keyboardInset }]}
      >
        <Text style={styles.name}>{course.name}</Text>
        {course.term ? <Text style={styles.meta}>{course.term}</Text> : null}
        <Text style={styles.meta}>
          Haftalık {formatNumber(course.weeklyHours)} saat · Devamsızlık %
          {formatNumber(course.absenceLimitPercent)} · Geçme {formatNumber(course.passingGrade)}
        </Text>
        <Button title="Düzenle" variant="secondary" onPress={() => router.push(`/course/${course.id}/edit`)} />
        <RevealProvider value={{ focusField, blurField }}>{children}</RevealProvider>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  message: { fontSize: 16, color: '#374151' },
  content: { padding: 16, gap: 12 },
  name: { fontSize: 22, fontWeight: '700', color: '#111827' },
  meta: { fontSize: 14, color: '#6b7280' },
});
