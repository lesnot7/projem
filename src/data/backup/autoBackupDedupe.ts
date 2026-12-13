import type { BackupFile } from '@/core/backup';
import type { BackupFileStore } from './fileStore';

/**
 * En son otomatik yedeğin VERİSİ (`data`) `current` ile aynı mı? `exportedAt` her seferinde
 * değiştiği için yalnızca `data` karşılaştırılır. Aynıysa yeni dosya yazmaya gerek yoktur
 * (art arda aynı içerikli içe aktarmalar 5'lik kotayı eski yedeklerle doldurmasın).
 * Okuma/ayrıştırma hatasında `false`: emin değilse yedek alınır.
 */
export async function sameAsLatestAutoBackup(store: BackupFileStore, current: BackupFile): Promise<boolean> {
  try {
    const [latest] = await store.listAutoBackups();
    if (!latest) return false;
    const saved = JSON.parse(await store.readAutoBackup(latest.fileName)) as Partial<BackupFile>;
    return saved.schemaVersion === current.schemaVersion && JSON.stringify(saved.data) === JSON.stringify(current.data);
  } catch {
    return false;
  }
}
