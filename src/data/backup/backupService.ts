import { exportFileName, isAutoBackupName, parseBackup, serializeBackup, type BackupError } from '@/core/backup';
import { LATEST_SCHEMA_VERSION } from '../migrations';
import type { SqlExecutor } from '../migrations/types';
import { exportBackup } from './exportBackup';
import type { AutoBackupEntry } from './fileStore';
import { readLastExportedAt, writeLastExportedAt } from './lastExported';
import { importBackup, type ImportDeps, type ImportMode, type ImportResult } from './importBackup';

export type RestoreOutcome =
  | { ok: true; result: ImportResult }
  | { ok: false; error: BackupError };

/** features katmanının (SQL görmeden) kullandığı yedekleme yüzeyi. */
export interface BackupService {
  /** Paylaşılacak yedek: `ogrenci-yedek-YYYY-AA-GG_SS-dd-ss.json` (yerel saat) adı ve JSON metni. */
  createExport(): Promise<{ fileName: string; text: string }>;
  /**
   * Metni doğrular (bozuk dosya/gelecek sürüm → `ok: false`, hiçbir şey yazılmaz),
   * sonra mevcut veriyle birleştirir (`merge`) veya yedeğin haline döndürür (`restore`). Otomatik yedek veya veritabanı hatasında fırlatır.
   */
  restoreFromText(text: string, mode?: ImportMode): Promise<RestoreOutcome>;
  /** Otomatik yedekler, en yeni önce (ad ve boyut). */
  listAutoBackups(): Promise<AutoBackupEntry[]>;
  /** Listedeki otomatik yedeğin metni (paylaşmak için). Geçersiz ad/okunamayan dosyada fırlatır. */
  readAutoBackup(fileName: string): Promise<string>;
  /**
   * Listedeki bir otomatik yedeği geri yükler (`restoreFromText` ile aynı doğrulama ve mod kuralları;
   * önce mevcut verinin yeni otomatik yedeği alınır). Bozuk dosya → `ok: false`, veri değişmez.
   */
  restoreAutoBackup(fileName: string, mode?: ImportMode): Promise<RestoreOutcome>;
  /** Son dışa aktarma zamanı (cihaza özgü, yedeğe girmez); hiç yoksa `null`. */
  getLastExportedAt(): Promise<string | null>;
  /** Paylaşım penceresi kapandıktan sonra çağrılır; şimdiki zamanı yazar. Otomatik yedekler sayılmaz. */
  markExported(): Promise<void>;
}

export function createBackupService(db: SqlExecutor, deps: ImportDeps): BackupService {
  const readAuto = async (fileName: string): Promise<string> => {
    if (!isAutoBackupName(fileName)) throw new Error('Geçersiz otomatik yedek adı.');
    return deps.store.readAutoBackup(fileName);
  };

  const service: BackupService = {
    async createExport() {
      const file = await exportBackup(db, deps);
      return {
        fileName: exportFileName(file.exportedAt, deps.utcOffsetMinutes?.() ?? 0),
        text: serializeBackup(file),
      };
    },

    async restoreFromText(text, mode = 'merge') {
      const parsed = parseBackup(text, { supportedVersion: LATEST_SCHEMA_VERSION });
      if (!parsed.ok) return { ok: false, error: parsed.error };
      return { ok: true, result: await importBackup(db, parsed.backup, deps, mode) };
    },

    listAutoBackups: () => deps.store.listAutoBackups(),

    readAutoBackup: readAuto,

    async restoreAutoBackup(fileName, mode = 'merge') {
      return service.restoreFromText(await readAuto(fileName), mode);
    },

    getLastExportedAt: () => readLastExportedAt(db),

    markExported: () => writeLastExportedAt(db, deps.now()),
  };
  return service;
}
