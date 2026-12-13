import { Directory, File, Paths } from 'expo-file-system';

import { isAutoBackupName } from '@/core/backup';
import type { BackupFileStore } from './fileStore';

/**
 * Otomatik yedekleri uygulama belge dizininde (sistem tarafından silinmeyen alan) saklar.
 * Dosya adı UTC zamanı içerdiği için ada göre sıralama = zamana göre sıralamadır.
 * Gerçek dosya sistemi gerektirdiği için cihazda doğrulanır; mantık BackupFileStore
 * arayüzü arkasında test edilir.
 */
export function createExpoBackupFileStore(): BackupFileStore {
  const directory = () => {
    const dir = new Directory(Paths.document, 'auto-backups');
    dir.create({ idempotent: true, intermediates: true });
    return dir;
  };

  const backups = () =>
    directory()
      .list()
      .filter((entry): entry is File => entry instanceof File && isAutoBackupName(entry.name))
      .sort((a, b) => b.name.localeCompare(a.name)); // en yeni önce

  return {
    async listAutoBackups() {
      return backups().map((f) => ({ fileName: f.name, sizeBytes: f.size ?? 0 }));
    },

    async readAutoBackup(fileName) {
      // Ad doğrulanır: yol ayracı içeren bir ad dizin dışındaki dosyayı okutamaz.
      if (!isAutoBackupName(fileName)) throw new Error('Geçersiz otomatik yedek adı.');
      const file = new File(directory(), fileName);
      if (!file.exists) throw new Error('Otomatik yedek dosyası bulunamadı.');
      return file.text();
    },

    async saveAutoBackup(fileName, text) {
      const file = new File(directory(), fileName);
      file.create({ overwrite: true });
      await file.write(text);
    },

    async pruneAutoBackups(keep) {
      for (const old of backups().slice(keep)) old.delete();
    },
  };
}
