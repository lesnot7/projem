import { Alert, StyleSheet, Text, View } from 'react-native';

import { autoBackupLabel, formatBytes } from '@/core/backup';
import type { AutoBackupEntry, ImportMode } from '@/data/backup';
import { Button } from '@/ui/Button';

interface Props {
  entries: readonly AutoBackupEntry[];
  busy: boolean;
  onRestore: (fileName: string, mode: ImportMode) => void;
  onShare: (fileName: string) => void;
  /** Yerel saat farkı (dk); varsayılan cihazın saat dilimi. */
  utcOffsetMinutes?: number;
}

/** Otomatik yedekler: en yeni önce; geri yükleme onaylıdır (mevcut verinin üzerine yazılır). */
export function AutoBackupList({
  entries,
  busy,
  onRestore,
  onShare,
  utcOffsetMinutes = -new Date().getTimezoneOffset(),
}: Props) {
  const sorted = [...entries].sort((a, b) => b.fileName.localeCompare(a.fileName));

  const confirmRestore = (entry: AutoBackupEntry, label: string) =>
    Alert.alert(
      'Otomatik yedeği geri yükle',
      `${label} tarihli otomatik yedek geri yüklenecek. Mevcut verilerin üzerine yazılabilir.\n\n` +
        'Birleştir: yedek mevcut verilerle birleştirilir, aynı kayıtta daha yeni olan kazanır ve ' +
        'hiçbir kayıt silinmez.\n\nYedeğin haline döndür: yedekteki kayıtlar kazanır, yedekte ' +
        'olmayan kayıtlar gizlenir.\n\nÖnce mevcut verinin yeni bir otomatik yedeği alınır.',
      [
        { text: 'İptal', style: 'cancel' },
        { text: 'Birleştir', onPress: () => onRestore(entry.fileName, 'merge') },
        { text: 'Yedeğin haline döndür', style: 'destructive', onPress: () => onRestore(entry.fileName, 'restore') },
      ],
    );

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Otomatik yedekler</Text>
      {sorted.length === 0 ? (
        <Text style={styles.empty}>
          Henüz otomatik yedek yok. Bir yedek içe aktarmadan önce mevcut verin otomatik yedeklenir.
        </Text>
      ) : null}
      {sorted.map((entry) => {
        const label = autoBackupLabel(entry.fileName, utcOffsetMinutes);
        return (
          <View key={entry.fileName} style={styles.row}>
            <Text style={styles.name}>
              {label} · {formatBytes(entry.sizeBytes)}
            </Text>
            <View style={styles.buttons}>
              <View style={styles.flex}>
                <Button
                  title="Geri yükle"
                  variant="secondary"
                  disabled={busy}
                  accessibilityLabel={`${label} otomatik yedeğini geri yükle`}
                  onPress={() => confirmRestore(entry, label)}
                />
              </View>
              <View style={styles.flex}>
                <Button
                  title="Paylaş"
                  variant="secondary"
                  disabled={busy}
                  accessibilityLabel={`${label} otomatik yedeğini paylaş`}
                  onPress={() => onShare(entry.fileName)}
                />
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  title: { fontSize: 13, fontWeight: '700', color: '#6b7280', textTransform: 'uppercase' },
  empty: { fontSize: 14, color: '#6b7280' },
  row: { backgroundColor: '#ffffff', borderRadius: 12, borderWidth: 1, borderColor: '#e5e7eb', padding: 12, gap: 8 },
  name: { fontSize: 15, color: '#111827', fontWeight: '600' },
  buttons: { flexDirection: 'row', gap: 8 },
  flex: { flex: 1 },
});
