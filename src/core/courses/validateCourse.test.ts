import { validateCourse, type CourseInput } from './validateCourse';

const valid: CourseInput = {
  name: 'Matematik',
  term: '2026 Güz',
  weeklyHours: 4,
  theoryHours: 3,
  practiceHours: 1,
  absenceLimitPercent: 30,
  semesterWeeks: 14,
  practiceAbsenceLimitPercent: null,
  passingGrade: 50,
  finalMinGrade: null,
};

function errorsOf(patch: Partial<CourseInput>) {
  const r = validateCourse({ ...valid, ...patch });
  return r.ok ? null : r.errors;
}

describe('validateCourse', () => {
  it('geçerli girdiyi aynen kabul eder', () => {
    expect(validateCourse(valid)).toEqual({ ok: true, value: valid });
  });

  it('adı kırpar, boş dönemi null yapar', () => {
    const r = validateCourse({ ...valid, name: '  Fizik  ', term: '   ' });
    expect(r).toMatchObject({ ok: true, value: { name: 'Fizik', term: null } });
  });

  it('dönem null ise null kalır', () => {
    expect(validateCourse({ ...valid, term: null })).toMatchObject({ ok: true, value: { term: null } });
  });

  describe('ad', () => {
    it('boş ad reddedilir', () => {
      expect(errorsOf({ name: '' })?.name).toBeDefined();
    });
    it('yalnızca boşluktan oluşan ad reddedilir', () => {
      expect(errorsOf({ name: '   ' })?.name).toBeDefined();
    });
  });

  describe('saatler', () => {
    it('negatif saat reddedilir', () => {
      expect(errorsOf({ weeklyHours: -1, theoryHours: 0, practiceHours: 0 })?.weeklyHours).toBeDefined();
      expect(errorsOf({ theoryHours: -1 })?.theoryHours).toBeDefined();
      expect(errorsOf({ practiceHours: -0.5 })?.practiceHours).toBeDefined();
    });
    it('0 saat kabul edilir', () => {
      expect(validateCourse({ ...valid, weeklyHours: 0, theoryHours: 0, practiceHours: 0 }).ok).toBe(true);
    });
    it('NaN ve Infinity reddedilir', () => {
      expect(errorsOf({ weeklyHours: NaN })?.weeklyHours).toBeDefined();
      expect(errorsOf({ theoryHours: Infinity })?.theoryHours).toBeDefined();
    });
    it('teori + uygulama haftalığa eşitse kabul edilir', () => {
      expect(validateCourse({ ...valid, weeklyHours: 4, theoryHours: 2, practiceHours: 2 }).ok).toBe(true);
    });
    it('teori + uygulama haftalığı aşarsa weeklyHours hatası verir', () => {
      expect(errorsOf({ weeklyHours: 3, theoryHours: 3, practiceHours: 1 })?.weeklyHours).toMatch(/aşamaz/);
    });
    it('ondalık toplamda kayan nokta hatası yanlış red üretmez (1.1 + 2.2 = 3.3)', () => {
      expect(validateCourse({ ...valid, weeklyHours: 3.3, theoryHours: 1.1, practiceHours: 2.2 }).ok).toBe(true);
    });
    it('tek tek geçersiz saat varken toplam hatası eklenmez', () => {
      const e = errorsOf({ weeklyHours: 1, theoryHours: -1, practiceHours: 5 });
      expect(e?.theoryHours).toBeDefined();
      expect(e?.weeklyHours).toBeUndefined();
    });
  });

  describe.each(['absenceLimitPercent', 'passingGrade'] as const)('%s', (field) => {
    it('0 ve 100 sınır değerleri kabul edilir', () => {
      expect(validateCourse({ ...valid, [field]: 0 }).ok).toBe(true);
      expect(validateCourse({ ...valid, [field]: 100 }).ok).toBe(true);
    });
    it('-1, 101 ve NaN reddedilir', () => {
      expect(errorsOf({ [field]: -1 })?.[field]).toBeDefined();
      expect(errorsOf({ [field]: 101 })?.[field]).toBeDefined();
      expect(errorsOf({ [field]: NaN })?.[field]).toBeDefined();
    });
  });

  describe('finalMinGrade', () => {
    it('null kabul edilir (opsiyonel)', () => {
      expect(validateCourse({ ...valid, finalMinGrade: null }).ok).toBe(true);
    });
    it('0 ve 100 kabul edilir', () => {
      expect(validateCourse({ ...valid, finalMinGrade: 0 }).ok).toBe(true);
      expect(validateCourse({ ...valid, finalMinGrade: 100 }).ok).toBe(true);
    });
    it('aralık dışı reddedilir', () => {
      expect(errorsOf({ finalMinGrade: 101 })?.finalMinGrade).toBeDefined();
      expect(errorsOf({ finalMinGrade: -5 })?.finalMinGrade).toBeDefined();
    });
  });

  it('birden çok hatayı birlikte döner', () => {
    const e = errorsOf({ name: '', passingGrade: 150, absenceLimitPercent: -1 });
    expect(Object.keys(e ?? {}).sort()).toEqual(['absenceLimitPercent', 'name', 'passingGrade']);
  });
});

describe('validateCourse: devamsızlık alanları', () => {
  const base = valid;
  it('hafta sayısı 1–52 tam sayı olmalı', () => {
    for (const semesterWeeks of [0, 53, 14.5, NaN]) {
      expect(validateCourse({ ...base, semesterWeeks }).ok).toBe(false);
    }
    expect(validateCourse({ ...base, semesterWeeks: 7 }).ok).toBe(true);
  });
  it('uygulama yüzdesi 0–100; uygulama saati 0 ise yok sayılıp null olur', () => {
    const bad = validateCourse({ ...base, practiceAbsenceLimitPercent: 120 });
    expect(bad).toMatchObject({ ok: false, errors: { practiceAbsenceLimitPercent: expect.any(String) } });
    const noPractice = validateCourse({ ...base, practiceHours: 0, theoryHours: 3, practiceAbsenceLimitPercent: 120 });
    expect(noPractice).toMatchObject({ ok: true, value: { practiceAbsenceLimitPercent: null } });
    expect(validateCourse({ ...base, practiceAbsenceLimitPercent: 20 })).toMatchObject({
      ok: true,
      value: { practiceAbsenceLimitPercent: 20 },
    });
  });
});
