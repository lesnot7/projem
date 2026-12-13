import type { Migration } from './types';

/**
 * Devamsızlık hesabı için ders alanları: `semesterWeeks` (dönem hafta sayısı, varsayılan 14)
 * ve uygulama için ayrı limit `practiceAbsenceLimitPercent` (NULL = genel limit geçerli).
 * Mevcut satırlar varsayılanı alır; `updatedAt` değişmez (kullanıcı düzenlemesi değil).
 */
export const migration0003: Migration = {
  version: 3,
  up: async (db) => {
    await db.execAsync(
      `ALTER TABLE courses ADD COLUMN semesterWeeks INTEGER NOT NULL DEFAULT 14
        CHECK (semesterWeeks BETWEEN 1 AND 52);`,
    );
    await db.execAsync(
      `ALTER TABLE courses ADD COLUMN practiceAbsenceLimitPercent REAL
        CHECK (practiceAbsenceLimitPercent IS NULL OR practiceAbsenceLimitPercent BETWEEN 0 AND 100);`,
    );
  },
};
