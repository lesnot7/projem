import { useEffect } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { lastBackupText } from '@/core/backup';
import { Button } from '@/ui/Button';
import { useBottomInset } from '@/ui/useBottomInset';
import { AutoBackupList } from './AutoBackupList';
import { BUSY_TEXT, EXPORTED_TEXT, importedText, statusAnnouncement } from './statusAnnouncement';
import { importHint } from './summarizeImport';
import { setBackupBusy } from './backupBusy';
import { useBackup, type BackupStatus } from './useBackup';
import { useBlockLeavingWhile } from './useBlockLeavingWhile';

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
      return <Text style={styles.success}>{EXPORTED_TEXT}</Text>;
    case 'imported': {
      const hint = importHint(status.result);
      return (
        <View style={styles.messages}>
          <Text style={styles.success}>{importedText(status.result)}</Text>
          {hint ? <Text style={styles.info}>{hint}</Text> : null}
        </View>
      );
    }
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
  const { status, busy, lastExportedAt, autoBackups, exportNow, pickAndImport, restoreAuto, shareAuto } =
    useBackup();
  const bottomInset = useBottomInset();
  useBlockLeavingWhile(busy); // işlem sürerken geri/çıkış engelli

  // Sekme çubuğu (`tabPress`) işlem sürerken sekme değişimini engellesin diye durumu paylaş.
  useEffect(() => {
    setBackupBusy(busy);
    return () => setBackupBusy(false);
  }, [busy]);

  // Durum değişince ekran okuyucuya duyur (iOS ve Android; rol/canlı bölge tek başına yetmez).
  useEffect(() => {
    const text = statusAnnouncement(status);
    if (text) AccessibilityInfo.announceForAccessibility(text);
  }, [status]);

  const confirmImport = () =>
    Alert.alert(
      'Yedekten geri yükle',
      'Birleştir: yedek mevcut verilerle birleştirilir, aynı kayıtta daha yeni olan kazanır ve ' +
        'hiçbir kayıt silinmez.\n\nYedeğin haline döndür: yedekteki kayıtlar kazanır (silinenler geri ' +
        'gelir), yedekte olmayan kayıtlar gizlenir.\n\nİkisinden önce mevcut verinin otomatik yedeği alınır.',
      [
        { text: 'İptal', style: 'cancel' },
        { text: 'Birleştir', onPress: () => void pickAndImport('merge') },
        {
          text: 'Yedeğin haline döndür',
          style: 'destructive',
          onPress: () => void pickAndImport('restore'),
        },
      ],
    );

  return (
    <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: 16 + bottomInset }]}>
      <Text style={styles.info}>
        Verilerin yalnızca bu cihazda tutulur. Yedek dosyasını istediğin yere kaydedebilir veya
        paylaşabilirsin.
      </Text>
      <Text style={styles.info}>{lastBackupText(lastExportedAt, new Date().toISOString())}</Text>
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
      <AutoBackupList
        entries={autoBackups}
        busy={busy}
        onRestore={(fileName, mode) => void restoreAuto(fileName, mode)}
        onShare={(fileName) => void shareAuto(fileName)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, width: '100%', maxWidth: 600, alignSelf: 'center', gap: 16 },
  actions: { gap: 12 },
  status: { minHeight: 24 },
  messages: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  info: { fontSize: 15, color: '#374151' },
  success: { fontSize: 15, color: '#15803d' },
  error: { fontSize: 15, color: '#dc2626' },
});
