import { formatDay, localDayIso, parseDayInput, shiftDayIso } from './dates';

describe('localDayIso', () => {
  it('yerel takvim gününü verir (UTC kaymasına uğramaz)', () => {
    expect(localDayIso(new Date(2026, 2, 5, 0, 30))).toBe('2026-03-05'); // yerel 00:30
    expect(localDayIso(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
  });
});

describe('shiftDayIso', () => {
  it('ay, yıl ve artık yıl sınırlarını geçer', () => {
    expect(shiftDayIso('2026-03-01', -1)).toBe('2026-02-28');
    expect(shiftDayIso('2024-03-01', -1)).toBe('2024-02-29');
    expect(shiftDayIso('2026-01-01', -1)).toBe('2025-12-31');
    expect(shiftDayIso('2026-03-29', 1)).toBe('2026-03-30');
  });
});

describe('parseDayInput', () => {
  it('GG.AA.YYYY ve tek haneli gün/ayı kabul eder', () => {
    expect(parseDayInput('05.03.2026')).toEqual({ ok: true, value: '2026-03-05' });
    expect(parseDayInput(' 5/3/2026 ')).toEqual({ ok: true, value: '2026-03-05' });
  });
  it('gerçek olmayan veya biçimsiz tarihi reddeder', () => {
    for (const bad of ['31.02.2026', '29.02.2025', '2026-03-05', '05.13.2026', '', '5.3.26', '01.01.1999']) {
      expect(parseDayInput(bad)).toEqual({ ok: false });
    }
    expect(parseDayInput('29.02.2024')).toEqual({ ok: true, value: '2024-02-29' });
  });
});

describe('formatDay', () => {
  it('ISO günü ve zaman damgasını GG.AA.YYYY yazar', () => {
    expect(formatDay('2026-03-05')).toBe('05.03.2026');
    expect(formatDay('2026-01-02T10:30:00.000Z')).toBe('02.01.2026');
    expect(formatDay('bozuk')).toBe('bozuk');
  });
});
