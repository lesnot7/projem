import { serializeBackup, type BackupData, type BackupFile } from '@/core/backup';
import { LATEST_SCHEMA_VERSION } from '../migrations';
import type { SqlExecutor } from '../migrations/types';
import { runInTransaction } from '../transaction';
import { exportBackup, type ExportDeps } from './exportBackup';
import {
  AutoBackupError,
  KEEP_AUTO_BACKUPS,
  autoBackupFileName,
  type BackupFileStore,
} from './fileStore';
import { sameAsLatestAutoBackup } from './autoBackupDedupe';
import { hideRowsMissingFromBackup } from './hideMissingRows';
import {
  hideChildrenOfDeletedCourses,
  mergeRows,
  type ImportMode,
  type TableCounts,
} from './rowWriter';
import { BACKUP_TABLES } from './tables';

export interface ImportDeps extends ExportDeps {
  store: BackupFileStore;
}

export type { ImportMode };
export type ImportResult = Record<keyof BackupData, TableCounts>;

const isEmpty = (data: BackupData) => BACKUP_TABLES.every(({ key }) => data[key].length === 0);

/**
 * Doğrulanmış (`parseBackup`) ve güncel şemaya taşınmış yedeği mevcut veriyle birleştirir.
 *
 * Her şey tek transaction'dadır: önce mevcut verinin otomatik yedeği dosyaya yazılır
 * (veri boşsa atlanır; yazılamazsa içe aktarma başlamaz), sonra satırlar birleştirilir.
 * Herhangi bir hatada veritabanı olduğu gibi kalır. `restore` modunda yedekteki satırlar kazanır, yedekte olmayan yerel satırlar
 * gizlenir (soft-delete). Başarıdan sonra eski otomatik
 * yedekler budanır (hata verirse yok sayılır).
 */
export async function importBackup(
  db: SqlExecutor,
  backup: BackupFile,
  deps: ImportDeps,
  mode: ImportMode = 'merge',
): Promise<ImportResult> {
  if (backup.schemaVersion !== LATEST_SCHEMA_VERSION) {
    throw new Error(
      `Yedek şema sürümü (${backup.schemaVersion}) güncel sürümle (${LATEST_SCHEMA_VERSION}) uyuşmuyor.`,
    );
  }

  const result = await runInTransaction(db, async (tx) => {
    const current = await exportBackup(tx, deps);
    if (!isEmpty(current.data) && !(await sameAsLatestAutoBackup(deps.store, current))) {
      try {
        await deps.store.saveAutoBackup(autoBackupFileName(current.exportedAt), serializeBackup(current));
      } catch (error) {
        throw new AutoBackupError(error);
      }
    }

    const counts = {} as ImportResult;
    for (const def of BACKUP_TABLES) {
      const touched = new Set<string>();
      counts[def.key] = await mergeRows(tx, def, backup.data[def.key], { mode, touched });
      if (mode === 'restore') {
        counts[def.key].hidden = await hideRowsMissingFromBackup(tx, def, touched, deps.now());
      }
    }
    await hideChildrenOfDeletedCourses(tx, deps.now());
    return counts;
  });

  await deps.store.pruneAutoBackups(KEEP_AUTO_BACKUPS).catch(() => undefined);
  return result;
}
