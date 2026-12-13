import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { backupSizeError } from '@/core/backup';
import type { BackupIO } from './backupIO';
import { staleBackupNames } from './tempBackups';

/** Önceki paylaşımların geçici kopyalarını siler; en iyi çaba, hata dışa aktarmayı engellemez. */
function cleanStaleCopies(keep: string): void {
  try {
    const entries = Paths.cache.list();
    const stale = new Set(staleBackupNames(entries.map((e) => e.name), keep));
    for (const entry of entries) {
      if (!stale.has(entry.name)) continue;
      try {
        entry.delete();
      } catch {
        // sonraki dışa aktarmada yeniden denenir
      }
    }
  } catch {
    // önbellek listelenemedi; yok say
  }
}

export const expoBackupIO: BackupIO = {
  async shareBackup(fileName, text) {
    if (!(await Sharing.isAvailableAsync())) {
      throw new Error('Bu cihazda paylaşım desteklenmiyor.');
    }
    cleanStaleCopies(fileName);
    const file = new File(Paths.cache, fileName);
    file.create({ overwrite: true });
    await file.write(text);
    // Dosya hemen silinmez: Android'de alıcı uygulama (Drive, Gmail) sonradan okuyabilir.
    // Sonraki dışa aktarmada `cleanStaleCopies` temizler.
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      UTI: 'public.json',
      dialogTitle: 'Yedeği paylaş',
    });
  },

  async pickBackupText() {
    // Android bazı sağlayıcılarda .json'u application/octet-stream gösterir; bu yüzden tüm türler.
    const picked = await File.pickFileAsync({ mimeTypes: '*/*' });
    if (picked.canceled) return null;
    const tooLarge = backupSizeError(picked.result.size);
    if (tooLarge) throw new Error(tooLarge); // dosyayı belleğe okumadan reddet
    return picked.result.text();
  },
};
