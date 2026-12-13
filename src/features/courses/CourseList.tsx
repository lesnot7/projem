import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/ui/Button';
import { useBottomInset } from '@/ui/useBottomInset';
import { useResponsiveLayout } from '@/ui/useResponsiveLayout';
import { CourseCard } from './CourseCard';
import { useCourses } from './useCourses';

/** Ders listesi: telefonda tek, tablette çift sütun. */
export function CourseList() {
  const router = useRouter();
  const { columns } = useResponsiveLayout();
  const bottomInset = useBottomInset();
  const { courses, loading, error, refresh } = useCourses();

  // Formdan dönünce liste güncellensin.
  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const addButton = <Button title="Ders ekle" onPress={() => router.push('/course/new')} />;

  if (loading) return <ActivityIndicator style={styles.center} />;
  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>Dersler yüklenemedi: {error}</Text>
        <Button title="Tekrar dene" variant="secondary" onPress={() => void refresh()} />
      </View>
    );
  }
  if (courses.length === 0) {
    return (
      <View style={styles.center}>
        <Text style={styles.message}>Henüz ders eklemedin.</Text>
        {addButton}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        key={`columns-${columns}`} // numColumns değişince FlatList yeniden kurulmalı
        data={courses}
        numColumns={columns}
        keyExtractor={(course) => course.id}
        columnWrapperStyle={columns > 1 ? styles.row : undefined}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View testID={`course-cell-${item.id}`} style={[styles.cell, { width: `${100 / columns}%` }]}>
            <CourseCard course={item} onPress={() => router.push(`/course/${item.id}`)} />
          </View>
        )}
      />
      <View style={[styles.footer, { paddingBottom: 16 + bottomInset }]}>{addButton}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 12 },
  message: { fontSize: 16, color: '#374151' },
  error: { fontSize: 15, color: '#dc2626', textAlign: 'center' },
  list: { padding: 10 },
  row: { alignItems: 'stretch' },
  cell: { padding: 6 }, // genişlik sütun sayısından gelir: tek kalan son kart satırı doldurmaz
  footer: { padding: 16 },
});
