import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { getDb } from '@/data/db';
import { createRepositories, type Repositories } from '@/data/repositories';
import { RepositoryProvider } from '@/features/courses/RepositoryProvider';

export default function RootLayout() {
  const [repositories, setRepositories] = useState<Repositories | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getDb()
      .then((db) => setRepositories(createRepositories(db)))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, []);

  if (error) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
        <Text>Veritabanı açılamadı: {error}</Text>
      </View>
    );
  }
  if (!repositories) {
    return (
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }
  return (
    <RepositoryProvider repositories={repositories}>
      <Stack>
        <Stack.Screen name="index" options={{ title: 'Derslerim' }} />
        <Stack.Screen name="course/new" options={{ title: 'Yeni ders' }} />
        <Stack.Screen name="course/[id]" options={{ title: 'Dersi düzenle' }} />
      </Stack>
    </RepositoryProvider>
  );
}
