import type { CourseInput } from '@/core/courses/validateCourse';
import type { Course } from '@/types/entities';

/** Form alanları ekranda metin olarak tutulur; sayıya çevirme burada yapılır. */
export interface CourseFormState {
  name: string;
  term: string;
  weeklyHours: string;
  theoryHours: string;
  practiceHours: string;
  absenceLimitPercent: string;
  passingGrade: string;
  finalMinGrade: string;
}

export type CourseFormField = keyof CourseFormState;

export function defaultFormState(): CourseFormState {
  return {
    name: '',
    term: '',
    weeklyHours: '',
    theoryHours: '',
    practiceHours: '0',
    absenceLimitPercent: '30',
    passingGrade: '50',
    finalMinGrade: '',
  };
}

const NUMBER_PATTERN = /^-?(\d+\.?\d*|\.\d+)$/;

/**
 * Metni sayıya çevirir. Türkçe klavyedeki ondalık virgülü (2,5) kabul eder.
 * Boş veya geçersiz metin NaN döner; core doğrulaması bunu "Geçerli bir sayı girin" yapar
 * (boş alan sessizce 0 sayılmaz).
 */
export function parseNumber(text: string): number {
  const normalized = text.trim().replace(',', '.');
  return NUMBER_PATTERN.test(normalized) ? Number(normalized) : NaN;
}

export function formToInput(form: CourseFormState): CourseInput {
  return {
    name: form.name,
    term: form.term,
    weeklyHours: parseNumber(form.weeklyHours),
    theoryHours: parseNumber(form.theoryHours),
    practiceHours: parseNumber(form.practiceHours),
    absenceLimitPercent: parseNumber(form.absenceLimitPercent),
    passingGrade: parseNumber(form.passingGrade),
    // Opsiyonel alan: boşsa null, doluysa (geçersiz dahil) sayı olarak doğrulanır.
    finalMinGrade: form.finalMinGrade.trim() === '' ? null : parseNumber(form.finalMinGrade),
  };
}

export function courseToForm(course: Course): CourseFormState {
  return {
    name: course.name,
    term: course.term ?? '',
    weeklyHours: String(course.weeklyHours),
    theoryHours: String(course.theoryHours),
    practiceHours: String(course.practiceHours),
    absenceLimitPercent: String(course.absenceLimitPercent),
    passingGrade: String(course.passingGrade),
    finalMinGrade: course.finalMinGrade === null ? '' : String(course.finalMinGrade),
  };
}

export function isSameForm(a: CourseFormState, b: CourseFormState): boolean {
  return (Object.keys(a) as CourseFormField[]).every((key) => a[key] === b[key]);
}
