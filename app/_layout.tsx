import Constants from 'expo-constants';
import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { createBackupService, type BackupService } from '@/data/backup';
import { createExpoBackupFileStore } from '@/data/backup/expoFileStore';
import { getDb } from '@/data/db';
import { createRepositories, type Repositories } from '@/data/repositories';
import { nowIso } from '@/data/repositories/ids';
import { BackupProvider } from '@/features/backup/BackupProvider';
import { expoBackupIO } from '@/features/backup/expoBackupIO';
import { RepositoryProvider } from '@/features/shared/RepositoryProvider';

interface Services {
  repositories: Repositories;
  backup: BackupService;
}

export default function RootLayout() {
  const [services, setServices] = useState<Services | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getDb()
      .then((db) =>
        setServices({
          repositories: createRepositories(db),
          backup: createBackupService(db, {
            now: nowIso,
            appVersion: Constants.expoConfig?.version ?? '0.0.0',
            utcOffsetMinutes: () => -new Date().getTimezoneOffset(),
            store: createExpoBackupFileStore(),
          }),
        }),
      )
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, []);

  if (error) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
        <Text>Veritabanı açılamadı: {error}</Text>
      </View>
    );
  }
  if (!services) {
    return (
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }
  return (
    <RepositoryProvider repositories={services.repositories}>
      <BackupProvider service={services.backup} io={expoBackupIO}>
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="course/new" options={{ title: 'Yeni ders' }} />
          <Stack.Screen name="course/[id]/index" options={{ title: 'Ders detayı' }} />
          <Stack.Screen name="course/[id]/component/new" options={{ title: 'Yeni sınav / ödev' }} />
          <Stack.Screen name="course/[id]/component/[componentId]" options={{ title: 'Sınav / ödevi düzenle' }} />
          <Stack.Screen name="course/[id]/edit" options={{ title: 'Dersi düzenle' }} />
        </Stack>
      </BackupProvider>
    </RepositoryProvider>
  );
}
