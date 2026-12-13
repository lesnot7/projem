/** Ders formunun doğrulanacak girdisi. Saf TS: hiçbir katmana bağlı değildir. */
export interface CourseInput {
  name: string;
  term: string | null;
  weeklyHours: number;
  theoryHours: number;
  practiceHours: number;
  absenceLimitPercent: number;
  passingGrade: number;
  finalMinGrade: number | null;
}

export type CourseField = keyof CourseInput;
export type CourseErrors = Partial<Record<CourseField, string>>;

export type CourseValidation =
  | { ok: true; value: CourseInput }
  | { ok: false; errors: CourseErrors };

/** Ondalık toplamlarda (1.1 + 2.2 gibi) kayan nokta hatasını tolere eder. */
const EPSILON = 1e-9;

function isNumber(v: number): boolean {
  return typeof v === 'number' && Number.isFinite(v);
}

function checkHours(errors: CourseErrors, field: CourseField, v: number): void {
  if (!isNumber(v)) errors[field] = 'Geçerli bir sayı girin.';
  else if (v < 0) errors[field] = 'Saat 0 veya daha büyük olmalı.';
}

function checkPercent(errors: CourseErrors, field: CourseField, v: number): void {
  if (!isNumber(v)) errors[field] = 'Geçerli bir sayı girin.';
  else if (v < 0 || v > 100) errors[field] = 'Değer 0 ile 100 arasında olmalı.';
}

/**
 * Girdiyi doğrular ve normalleştirir (ad kırpılır, boş dönem null olur).
 * Başarısızsa alan başına ilk hata mesajını döner.
 */
export function validateCourse(input: CourseInput): CourseValidation {
  const errors: CourseErrors = {};

  const name = typeof input.name === 'string' ? input.name.trim() : '';
  if (name.length === 0) errors.name = 'Ders adı boş olamaz.';

  checkHours(errors, 'weeklyHours', input.weeklyHours);
  checkHours(errors, 'theoryHours', input.theoryHours);
  checkHours(errors, 'practiceHours', input.practiceHours);

  if (!errors.weeklyHours && !errors.theoryHours && !errors.practiceHours) {
    if (input.theoryHours + input.practiceHours > input.weeklyHours + EPSILON) {
      errors.weeklyHours = 'Teori + uygulama saati haftalık saati aşamaz.';
    }
  }

  checkPercent(errors, 'absenceLimitPercent', input.absenceLimitPercent);
  checkPercent(errors, 'passingGrade', input.passingGrade);
  if (input.finalMinGrade !== null) checkPercent(errors, 'finalMinGrade', input.finalMinGrade);

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const term = input.term?.trim() ?? '';
  return {
    ok: true,
    value: { ...input, name, term: term.length > 0 ? term : null },
  };
}
