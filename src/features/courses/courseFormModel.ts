import type { CourseInput } from '@/core/courses/validateCourse';
import { formatNumber } from '@/core/numbers/formatNumber';
import { parseNumber } from '@/core/numbers/parseNumber';
import type { Course } from '@/types/entities';

/** Form alanları ekranda metin olarak tutulur; sayıya çevirme burada yapılır. */
export interface CourseFormState {
  name: string;
  term: string;
  weeklyHours: string;
  theoryHours: string;
  practiceHours: string;
  absenceLimitPercent: string;
  semesterWeeks: string;
  /** Yalnızca uygulama saati > 0 iken görünür; boş = genel limit. */
  practiceAbsenceLimitPercent: string;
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
    semesterWeeks: '14',
    practiceAbsenceLimitPercent: '20',
    passingGrade: '50',
    finalMinGrade: '',
  };
}

export function formToInput(form: CourseFormState): CourseInput {
  return {
    name: form.name,
    term: form.term,
    weeklyHours: parseNumber(form.weeklyHours),
    theoryHours: parseNumber(form.theoryHours),
    practiceHours: parseNumber(form.practiceHours),
    absenceLimitPercent: parseNumber(form.absenceLimitPercent),
    semesterWeeks: parseNumber(form.semesterWeeks),
    practiceAbsenceLimitPercent:
      form.practiceAbsenceLimitPercent.trim() === '' ? null : parseNumber(form.practiceAbsenceLimitPercent),
    passingGrade: parseNumber(form.passingGrade),
    // Opsiyonel alan: boşsa null, doluysa (geçersiz dahil) sayı olarak doğrulanır.
    finalMinGrade: form.finalMinGrade.trim() === '' ? null : parseNumber(form.finalMinGrade),
  };
}

/** Formda değer kaybı olmasın diye gösterimdeki 2 basamaktan geniş yazılır (ondalık virgülle). */
const FORM_DIGITS = 6;
const formNumber = (n: number) => formatNumber(n, FORM_DIGITS);

export function courseToForm(course: Course): CourseFormState {
  return {
    name: course.name,
    term: course.term ?? '',
    weeklyHours: formNumber(course.weeklyHours),
    theoryHours: formNumber(course.theoryHours),
    practiceHours: formNumber(course.practiceHours),
    absenceLimitPercent: formNumber(course.absenceLimitPercent),
    semesterWeeks: formNumber(course.semesterWeeks),
    practiceAbsenceLimitPercent:
      course.practiceAbsenceLimitPercent === null ? '' : formNumber(course.practiceAbsenceLimitPercent),
    passingGrade: formNumber(course.passingGrade),
    finalMinGrade: course.finalMinGrade === null ? '' : formNumber(course.finalMinGrade),
  };
}

const NUMERIC_FIELDS: ReadonlySet<CourseFormField> = new Set<CourseFormField>([
  'weeklyHours',
  'theoryHours',
  'practiceHours',
  'absenceLimitPercent',
  'semesterWeeks',
  'practiceAbsenceLimitPercent',
  'passingGrade',
  'finalMinGrade',
]);

/** Sayı alanlarında "2,5" ile "2.5" aynı değerdir (değişmemiş sayılır); geçersiz/boş metin birebir karşılaştırılır. */
export function isSameForm(a: CourseFormState, b: CourseFormState): boolean {
  return (Object.keys(a) as CourseFormField[]).every((key) => {
    if (a[key] === b[key]) return true;
    if (!NUMERIC_FIELDS.has(key)) return false;
    const x = parseNumber(a[key]);
    return Number.isFinite(x) && x === parseNumber(b[key]);
  });
}
