import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/ui/Button';
import { useBottomInset } from '@/ui/useBottomInset';
import { summarizeImport } from './summarizeImport';
import { useBackup, type BackupStatus } from './useBackup';

const BUSY_TEXT = { export: 'Yedek hazırlanıyor…', import: 'Geri yükleniyor…' } as const;

function StatusMessage({ status }: { status: BackupStatus }) {
  switch (status.kind) {
    case 'busy':
      return (
        <View style={styles.row}>
          <ActivityIndicator />
          <Text style={styles.info}>{BUSY_TEXT[status.action]}</Text>
        </View>
      );
    case 'exported':
      return <Text style={styles.success}>Yedek dışa aktarıldı.</Text>;
    case 'imported':
      return (
        <Text style={styles.success}>
          Geri yükleme tamamlandı: {summarizeImport(status.result)}
        </Text>
      );
    case 'error':
      return (
        <Text accessibilityRole="alert" style={styles.error}>
          {status.message}
        </Text>
      );
    default:
      return null;
  }
}

/** Yedeği dışa aktarma / yedekten geri yükleme. İşlem sürerken butonlar kilitlidir. */
export function BackupScreen() {
  const { status, busy, exportNow, pickAndImport } = useBackup();
  const bottomInset = useBottomInset();

  const confirmImport = () =>
    Alert.alert(
      'Yedekten geri yükle',
      'Yedek, mevcut verilerle birleştirilir: aynı kayıtta daha yeni olan kazanır ve hiçbir kayıt ' +
        'silinmez. İşlemden önce mevcut verinin otomatik yedeği alınır.',
      [
        { text: 'İptal', style: 'cancel' },
        { text: 'Dosya seç', onPress: () => void pickAndImport() },
      ],
    );

  return (
    <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: 16 + bottomInset }]}>
      <Text style={styles.info}>
        Verilerin yalnızca bu cihazda tutulur. Yedek dosyasını istediğin yere kaydedebilir veya
        paylaşabilirsin.
      </Text>
      <View style={styles.actions}>
        <Button title="Yedeği dışa aktar" disabled={busy} onPress={() => void exportNow()} />
        <Button
          title="Yedekten geri yükle"
          variant="secondary"
          disabled={busy}
          onPress={confirmImport}
        />
      </View>
      <View style={styles.status}>
        <StatusMessage status={status} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, width: '100%', maxWidth: 600, alignSelf: 'center', gap: 16 },
  actions: { gap: 12 },
  status: { minHeight: 24 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  info: { fontSize: 15, color: '#374151' },
  success: { fontSize: 15, color: '#15803d' },
  error: { fontSize: 15, color: '#dc2626' },
});
