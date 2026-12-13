import { parseNumber } from '../numbers/parseNumber';
import { parseDayInput } from './dates';
import type { AbsenceType, AttendanceCourse } from './types';

export const MAX_ABSENCE_HOURS = 24;

export interface AbsenceFormValues {
  date: string; // GG.AA.YYYY
  hours: string;
  type: AbsenceType;
  note: string;
}

export interface AbsenceInput {
  date: string; // YYYY-MM-DD
  hours: number;
  type: AbsenceType;
  note: string | null;
}

export type AbsenceField = 'date' | 'hours' | 'type';
export type AbsenceErrors = Partial<Record<AbsenceField, string>>;
export type AbsenceValidation = { ok: true; value: AbsenceInput } | { ok: false; errors: AbsenceErrors };

/** Saati olmayan türe devamsızlık girilemez (limiti 0 olan türe yanlışlıkla kayıt). */
export function allowedAbsenceTypes(
  course: Pick<AttendanceCourse, 'theoryHours' | 'practiceHours'>,
): Record<AbsenceType, boolean> {
  return { theory: course.theoryHours > 0, practice: course.practiceHours > 0 };
}

export function validateAbsence(
  values: AbsenceFormValues,
  allowed: Record<AbsenceType, boolean>,
): AbsenceValidation {
  const errors: AbsenceErrors = {};
  const date = parseDayInput(values.date);
  if (!date.ok) errors.date = 'Tarihi GG.AA.YYYY olarak girin.';

  const hours = parseNumber(values.hours);
  if (!Number.isFinite(hours)) errors.hours = 'Geçerli bir saat girin.';
  else if (hours <= 0 || hours > MAX_ABSENCE_HOURS) errors.hours = `Saat 0'dan büyük, en çok ${MAX_ABSENCE_HOURS} olmalı.`;

  if (!allowed[values.type]) errors.type = 'Bu derste seçilen türde ders saati yok.';

  if (!date.ok || Object.keys(errors).length > 0) return { ok: false, errors };
  const note = values.note.trim();
  return { ok: true, value: { date: date.value, hours, type: values.type, note: note === '' ? null : note } };
}
