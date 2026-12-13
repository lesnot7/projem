import { Directory, File, Paths } from 'expo-file-system';

import type { BackupFileStore } from './fileStore';

const PREFIX = 'otomatik-yedek-';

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

  return {
    async saveAutoBackup(fileName, text) {
      const file = new File(directory(), fileName);
      file.create({ overwrite: true });
      await file.write(text);
    },

    async pruneAutoBackups(keep) {
      const backups = directory()
        .list()
        .filter((entry): entry is File => entry instanceof File && entry.name.startsWith(PREFIX))
        .sort((a, b) => b.name.localeCompare(a.name)); // en yeni önce
      for (const old of backups.slice(keep)) old.delete();
    },
  };
}
