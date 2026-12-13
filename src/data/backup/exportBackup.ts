import { buildBackup, type BackupData, type BackupFile } from '@/core/backup';
import { LATEST_SCHEMA_VERSION } from '../migrations';
import type { SqlExecutor } from '../migrations/types';
import type { Clock } from '../repositories/types';
import { runInTransaction } from '../transaction';
import { BACKUP_TABLES } from './tables';

export interface ExportDeps {
  now: Clock;
  appVersion: string;
  /** Yerel saat dilimi ofseti (dk, UTC'den ileri +); yalnızca paylaşım dosya adı için. Varsayılan 0. */
  utcOffsetMinutes?: () => number;
}

/** Tüm tabloların tam satırları; silinmiş (soft-delete) kayıtlar dahil. Tek anlık görüntü. */
export async function readAllData(db: SqlExecutor): Promise<BackupData> {
  return runInTransaction(db, async (tx) => {
    const data: Record<string, unknown[]> = {};
    for (const { key, table, columns } of BACKUP_TABLES) {
      data[key] = await tx.getAllAsync(
        `SELECT ${columns.join(', ')} FROM ${table} ORDER BY createdAt, id`,
        [],
      );
    }
    return data as unknown as BackupData;
  });
}

export async function exportBackup(db: SqlExecutor, deps: ExportDeps): Promise<BackupFile> {
  const data = await readAllData(db);
  return buildBackup(data, {
    schemaVersion: LATEST_SCHEMA_VERSION,
    exportedAt: deps.now(),
    appVersion: deps.appVersion,
  });
}
