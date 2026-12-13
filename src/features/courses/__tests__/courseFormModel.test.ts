import type { Course } from '@/types/entities';
import {
  courseToForm,
  defaultFormState,
  formToInput,
  isSameForm,
} from '../courseFormModel';

describe('formToInput', () => {
  it('varsayılan formda boş zorunlu sayılar NaN olur (0 sayılmaz)', () => {
    const input = formToInput(defaultFormState());
    expect(Number.isNaN(input.weeklyHours)).toBe(true);
    expect(Number.isNaN(input.theoryHours)).toBe(true);
    expect(input.practiceHours).toBe(0);
    expect(input.absenceLimitPercent).toBe(30);
    expect(input.semesterWeeks).toBe(14);
    expect(input.practiceAbsenceLimitPercent).toBe(20); // yeni derste varsayılan 20 (uygulama saati girilince görünür)
    expect(input.passingGrade).toBe(50);
  });

  it('boş uygulama limiti null olur; doluysa sayıya çevrilir', () => {
    const base = defaultFormState();
    expect(formToInput({ ...base, practiceAbsenceLimitPercent: ' ' }).practiceAbsenceLimitPercent).toBeNull();
    expect(formToInput({ ...base, practiceAbsenceLimitPercent: '15' }).practiceAbsenceLimitPercent).toBe(15);
  });

  it('boş finalMinGrade null olur; doluysa sayıya çevrilir; geçersizse NaN', () => {
    const base = defaultFormState();
    expect(formToInput({ ...base, finalMinGrade: '  ' }).finalMinGrade).toBeNull();
    expect(formToInput({ ...base, finalMinGrade: '45,5' }).finalMinGrade).toBe(45.5);
    expect(Number.isNaN(formToInput({ ...base, finalMinGrade: 'x' }).finalMinGrade as number)).toBe(true);
  });
});

describe('courseToForm', () => {
  const course: Course = {
    id: 'c1',
    createdAt: null,
    updatedAt: '2026-01-01T00:00:00.000Z',
    deletedAt: null,
    name: 'Fizik',
    term: null,
    weeklyHours: 4.5,
    theoryHours: 3,
    practiceHours: 1.5,
    absenceLimitPercent: 25,
    semesterWeeks: 14,
    practiceAbsenceLimitPercent: null,
    passingGrade: 60,
    finalMinGrade: null,
  };

  it('sayıları metne, null alanları boş metne çevirir', () => {
    expect(courseToForm(course)).toEqual({
      name: 'Fizik',
      term: '',
      weeklyHours: '4,5',
      theoryHours: '3',
      practiceHours: '1,5',
      absenceLimitPercent: '25',
      semesterWeeks: '14',
      practiceAbsenceLimitPercent: '',
      passingGrade: '60',
      finalMinGrade: '',
    });
  });

  it('ondalık virgülle yazar; gösterimdeki 2 basamak sınırı formda uygulanmaz', () => {
    expect(courseToForm({ ...course, weeklyHours: 2.125 }).weeklyHours).toBe('2,125');
  });

  it('formToInput ile gidiş-dönüş değeri korur', () => {
    const input = formToInput(courseToForm({ ...course, finalMinGrade: 40, term: '2026 Güz' }));
    expect(input).toMatchObject({ weeklyHours: 4.5, practiceHours: 1.5, finalMinGrade: 40, term: '2026 Güz' });
  });
});

describe('isSameForm', () => {
  it('aynı değerler eşit, bir alan farklıysa eşit değil', () => {
    const a = defaultFormState();
    expect(isSameForm(a, defaultFormState())).toBe(true);
    expect(isSameForm(a, { ...a, name: 'x' })).toBe(false);
  });

  it('sayı alanlarında 2,5 ile 2.5 aynı değerdir; metin alanlarında birebir karşılaştırılır', () => {
    const a = { ...defaultFormState(), weeklyHours: '2,5' };
    expect(isSameForm(a, { ...a, weeklyHours: '2.5' })).toBe(true);
    expect(isSameForm(a, { ...a, weeklyHours: '2,50' })).toBe(true);
    expect(isSameForm(a, { ...a, weeklyHours: '2,6' })).toBe(false);
    expect(isSameForm({ ...a, name: 'Ali' }, { ...a, name: 'ali' })).toBe(false);
  });

  it('boş veya geçersiz sayı metni değişmiş sayılır', () => {
    const a = defaultFormState(); // weeklyHours ''
    expect(isSameForm(a, { ...a, weeklyHours: '0' })).toBe(false);
    expect(isSameForm(a, { ...a, weeklyHours: 'abc' })).toBe(false);
    expect(isSameForm({ ...a, weeklyHours: 'abc' }, { ...a, weeklyHours: 'abd' })).toBe(false);
  });
});
