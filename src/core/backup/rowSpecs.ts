import { COMPONENT_KINDS } from '../grading/kind';
import { isFiniteNumber, isPercent } from '../numbers/ranges';
import type { BackupData } from './types';

export type FieldCheck = (value: unknown) => boolean;

const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Katı UTC ISO-8601 (milisaniyeli, Z'li). Biçim sabit olduğu için `updatedAt`
 * karşılaştırması düz metin sıralamasıyla güvenle yapılabilir.
 */
export function isIsoUtc(v: unknown): v is string {
  return (
    typeof v === 'string' &&
    ISO_UTC.test(v) &&
    !Number.isNaN(Date.parse(v)) &&
    new Date(v).toISOString() === v
  );
}

/** Yoklama tarihi: tam UTC ISO ya da takvim günü (YYYY-MM-DD). */
const dayOrIso: FieldCheck = (v) =>
  isIsoUtc(v) ||
  (typeof v === 'string' && DAY.test(v) && new Date(`${v}T00:00:00.000Z`).toISOString().startsWith(v));

const text: FieldCheck = (v) => typeof v === 'string';
const nonEmpty: FieldCheck = (v) => typeof v === 'string' && v.trim().length > 0;
const finite = isFiniteNumber;
const hours: FieldCheck = (v) => finite(v) && v >= 0;
const percent: FieldCheck = isPercent;
const weeks: FieldCheck = (v) => Number.isInteger(v) && (v as number) >= 1 && (v as number) <= 52;
const wholeMinutes: FieldCheck = (v) => Number.isInteger(v) && (v as number) >= 0;
const nullable = (check: FieldCheck): FieldCheck => (v) => v === null || check(v);
const oneOf = (...allowed: string[]): FieldCheck => (v) => typeof v === 'string' && allowed.includes(v);

const base = {
  id: nonEmpty,
  createdAt: nullable(isIsoUtc),
  updatedAt: isIsoUtc,
  deletedAt: nullable(isIsoUtc),
};

/** Tablo başına alan doğrulayıcıları. Burada olmayan alanlar yedekten atılır. */
export const ROW_SPECS: Record<keyof BackupData, Record<string, FieldCheck>> = {
  courses: {
    ...base,
    name: nonEmpty,
    term: nullable(text),
    weeklyHours: hours,
    theoryHours: hours,
    practiceHours: hours,
    absenceLimitPercent: percent,
    semesterWeeks: weeks,
    practiceAbsenceLimitPercent: nullable(percent),
    passingGrade: percent,
    finalMinGrade: nullable(percent),
  },
  gradeComponents: {
    ...base,
    courseId: nonEmpty,
    name: nonEmpty,
    weight: percent,
    score: nullable(percent),
    kind: oneOf(...COMPONENT_KINDS),
  },
  absences: {
    ...base,
    courseId: nonEmpty,
    date: dayOrIso,
    hours,
    type: oneOf('theory', 'practice'),
    note: nullable(text),
  },
  focusSessions: {
    ...base,
    courseId: nullable(nonEmpty),
    startedAt: isIsoUtc,
    plannedEndAt: isIsoUtc,
    completedAt: nullable(isIsoUtc),
    durationMin: wholeMinutes,
    type: oneOf('work', 'break'),
  },
  settings: { ...base, key: nonEmpty, value: text },
};

export const TABLES = Object.keys(ROW_SPECS) as (keyof BackupData)[];
