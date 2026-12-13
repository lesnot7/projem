import type { BackupMigration } from './types';

/**
 * Eski sürüm yedekleri güncel sürüme taşıyan adımlar. Şema değişikliğiyle (yeni migration +
 * schemaVersion artışı) birlikte buraya `{ from: N, migrate }` eklenir.
 */
export const BACKUP_MIGRATIONS: readonly BackupMigration[] = [];

export type MigrateResult =
  | { ok: true; value: Record<string, unknown> }
  | { ok: false; message: string };

/**
 * `fromVersion` → `toVersion` arasındaki adımları sırayla uygular; her adım sonrası
 * `schemaVersion` bir artar. Eksik adım veya adımın hata vermesi başarısızlıktır.
 */
export function migrateBackup(
  raw: Record<string, unknown>,
  fromVersion: number,
  toVersion: number,
  migrations: readonly BackupMigration[] = BACKUP_MIGRATIONS,
): MigrateResult {
  let current = raw;
  for (let version = fromVersion; version < toVersion; version++) {
    const step = migrations.find((m) => m.from === version);
    if (!step) {
      return { ok: false, message: `Sürüm ${version} yedeği için dönüştürme adımı yok.` };
    }
    try {
      current = { ...step.migrate(current), schemaVersion: version + 1 };
    } catch (e) {
      const reason = e instanceof Error ? e.message : String(e);
      return { ok: false, message: `Sürüm ${version} yedeği dönüştürülemedi: ${reason}` };
    }
  }
  return { ok: true, value: current };
}
