import type { Absence, Course, FocusSession, GradeComponent, Setting } from '@/types/entities';

/** Yedekteki tüm tablolar; silinmiş (soft-delete) kayıtlar dahil, tam satırlar. */
export interface BackupData {
  courses: Course[];
  gradeComponents: GradeComponent[];
  absences: Absence[];
  focusSessions: FocusSession[];
  settings: Setting[];
}

export interface BackupFile {
  schemaVersion: number;
  /** UTC ISO-8601 */
  exportedAt: string;
  appVersion: string;
  data: BackupData;
}

/** Yedek dosyasının metin olarak kabul edilen en büyük uzunluğu (bellek koruması). */
export const MAX_BACKUP_CHARS = 20_000_000;

export type BackupErrorCode =
  | 'too-large'
  | 'invalid-json'
  | 'invalid-format'
  | 'future-version'
  | 'migration-failed'
  | 'invalid-data';

export interface BackupError {
  code: BackupErrorCode;
  /** Kullanıcıya gösterilebilir Türkçe mesaj. */
  message: string;
  /** Hatalı alanın yolu (ör. data.courses[2].passingGrade). */
  detail?: string;
}

export type ParseBackupResult =
  | { ok: true; backup: BackupFile }
  | { ok: false; error: BackupError };

/** `from` sürümündeki ham yedeği `from + 1` sürümüne taşır. */
export interface BackupMigration {
  from: number;
  migrate: (file: Record<string, unknown>) => Record<string, unknown>;
}

export interface ParseBackupOptions {
  /** Bu uygulamanın yazdığı/okuyabildiği şema sürümü (data katmanındaki LATEST_SCHEMA_VERSION). */
  supportedVersion: number;
  /** Varsayılan: BACKUP_MIGRATIONS. */
  migrations?: readonly BackupMigration[];
}
