import { errorMessage } from '../errors/errorMessage';
import { isFinalName } from '../grading/kind';
import type { BackupMigration } from './types';

/**
 * Eski sürüm yedekleri güncel sürüme taşıyan adımlar. Şema değişikliğiyle (yeni migration +
 * schemaVersion artışı) birlikte buraya `{ from: N, migrate }` eklenir.
 */
/** v1 → v2: her not bileşenine `kind` ekler (adı "Final" olan `final`, diğerleri `regular`). Bozuk biçime dokunmaz; satır doğrulaması reddeder. */
function addComponentKind(raw: Record<string, unknown>): Record<string, unknown> {
  const data = raw.data;
  if (typeof data !== 'object' || data === null || !Array.isArray((data as Record<string, unknown>).gradeComponents)) {
    return raw;
  }
  const rows = (data as { gradeComponents: unknown[] }).gradeComponents.map((row) =>
    typeof row === 'object' && row !== null && !Array.isArray(row)
      ? { ...row, kind: isFinalName(String((row as Record<string, unknown>).name)) ? 'final' : 'regular' }
      : row,
  );
  return { ...raw, data: { ...data, gradeComponents: rows } };
}

/** v2 → v3: derslere `semesterWeeks` (14) ve `practiceAbsenceLimitPercent` (null) ekler. */
function addAttendanceFields(raw: Record<string, unknown>): Record<string, unknown> {
  const data = raw.data;
  if (typeof data !== 'object' || data === null || !Array.isArray((data as Record<string, unknown>).courses)) {
    return raw;
  }
  const rows = (data as { courses: unknown[] }).courses.map((row) =>
    typeof row === 'object' && row !== null && !Array.isArray(row)
      ? { semesterWeeks: 14, practiceAbsenceLimitPercent: null, ...row }
      : row,
  );
  return { ...raw, data: { ...data, courses: rows } };
}

export const BACKUP_MIGRATIONS: readonly BackupMigration[] = [
  { from: 1, migrate: addComponentKind },
  { from: 2, migrate: addAttendanceFields },
];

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
      return { ok: false, message: `Sürüm ${version} yedeği dönüştürülemedi: ${errorMessage(e)}` };
    }
  }
  return { ok: true, value: current };
}
