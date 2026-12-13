import { ROW_SPECS, TABLES } from './rowSpecs';
import type { BackupData, BackupError } from './types';

export type ValidateDataResult = { ok: true; data: BackupData } | { ok: false; error: BackupError };

type Reason = 'invalid' | 'duplicate' | 'orphan';

const REASON_TEXT: Record<Reason, string> = {
  invalid: 'alanı geçersiz',
  duplicate: 'yinelenen bir kayıt içeriyor',
  orphan: 'var olmayan bir derse bağlı',
};

function fail(path: string, reason: Reason): ValidateDataResult {
  return {
    ok: false,
    error: {
      code: 'invalid-data',
      message: `Yedek dosyası bozuk: "${path}" ${REASON_TEXT[reason]}.`,
      detail: path,
    },
  };
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/**
 * Satırları alan alan doğrular, bilinmeyen alanları atar, yinelenen id/anahtar ve
 * yetim `courseId` referanslarını reddeder. Silinmiş (soft-delete) dersler geçerli referanstır.
 */
export function validateData(raw: unknown): ValidateDataResult {
  if (!isObject(raw)) return fail('data', 'invalid');
  const out = {} as Record<string, Record<string, unknown>[]>;

  for (const table of TABLES) {
    const rows = raw[table];
    if (!Array.isArray(rows)) return fail(`data.${table}`, 'invalid');
    const spec = ROW_SPECS[table];
    const seen = new Set<unknown>();
    const seenKeys = new Set<unknown>();
    out[table] = [];

    for (let i = 0; i < rows.length; i++) {
      const row: unknown = rows[i];
      const at = `data.${table}[${i}]`;
      if (!isObject(row)) return fail(at, 'invalid');

      const clean: Record<string, unknown> = {};
      for (const [field, check] of Object.entries(spec)) {
        if (!check(row[field])) return fail(`${at}.${field}`, 'invalid');
        clean[field] = row[field];
      }
      if (seen.has(clean.id)) return fail(`${at}.id`, 'duplicate');
      seen.add(clean.id);
      if (table === 'settings') {
        if (seenKeys.has(clean.key)) return fail(`${at}.key`, 'duplicate');
        seenKeys.add(clean.key);
      }
      out[table].push(clean);
    }
  }

  const courseIds = new Set(out.courses.map((c) => c.id));
  for (const table of ['gradeComponents', 'absences', 'focusSessions'] as const) {
    for (let i = 0; i < out[table].length; i++) {
      const courseId = out[table][i].courseId;
      if (courseId !== null && !courseIds.has(courseId)) {
        return fail(`data.${table}[${i}].courseId`, 'orphan');
      }
    }
  }
  return { ok: true, data: out as unknown as BackupData };
}
