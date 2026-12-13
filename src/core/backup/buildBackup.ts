import type { BackupData, BackupFile } from './types';

export interface BackupMeta {
  schemaVersion: number;
  /** UTC ISO-8601 */
  exportedAt: string;
  appVersion: string;
}

export function buildBackup(data: BackupData, meta: BackupMeta): BackupFile {
  return {
    schemaVersion: meta.schemaVersion,
    exportedAt: meta.exportedAt,
    appVersion: meta.appVersion,
    data,
  };
}

/** Dosyaya yazılacak metin (okunabilir, 2 boşluk girintili). */
export function serializeBackup(file: BackupFile): string {
  return JSON.stringify(file, null, 2);
}
