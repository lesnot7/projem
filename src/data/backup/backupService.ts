import { parseBackup, serializeBackup, type BackupError } from '@/core/backup';
import { LATEST_SCHEMA_VERSION } from '../migrations';
import type { SqlExecutor } from '../migrations/types';
import { exportBackup } from './exportBackup';
import { importBackup, type ImportDeps, type ImportResult } from './importBackup';

export type RestoreOutcome =
  | { ok: true; result: ImportResult }
  | { ok: false; error: BackupError };

/** features katmanının (SQL görmeden) kullandığı yedekleme yüzeyi. */
export interface BackupService {
  /** Paylaşılacak yedek: `ogrenci-yedek-YYYY-MM-DD.json` adı ve JSON metni. */
  createExport(): Promise<{ fileName: string; text: string }>;
  /**
   * Metni doğrular (bozuk dosya/gelecek sürüm → `ok: false`, hiçbir şey yazılmaz),
   * sonra mevcut veriyle birleştirir. Otomatik yedek veya veritabanı hatasında fırlatır.
   */
  restoreFromText(text: string): Promise<RestoreOutcome>;
}

export function createBackupService(db: SqlExecutor, deps: ImportDeps): BackupService {
  return {
    async createExport() {
      const file = await exportBackup(db, deps);
      return {
        fileName: `ogrenci-yedek-${file.exportedAt.slice(0, 10)}.json`,
        text: serializeBackup(file),
      };
    },

    async restoreFromText(text) {
      const parsed = parseBackup(text, { supportedVersion: LATEST_SCHEMA_VERSION });
      if (!parsed.ok) return { ok: false, error: parsed.error };
      return { ok: true, result: await importBackup(db, parsed.backup, deps) };
    },
  };
}
