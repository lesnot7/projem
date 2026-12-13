import { allowedAbsenceTypes, validateAbsence } from './validateAbsence';

const both = { theory: true, practice: true };
const ok = { date: '05.03.2026', hours: '2', type: 'theory' as const, note: '' };

describe('validateAbsence', () => {
  it('geçerli girdiyi çevirir (ondalık virgül, boş not null)', () => {
    expect(validateAbsence({ ...ok, hours: '1,5', note: '  Rapor ' }, both)).toEqual({
      ok: true,
      value: { date: '2026-03-05', hours: 1.5, type: 'theory', note: 'Rapor' },
    });
    expect(validateAbsence(ok, both)).toMatchObject({ ok: true, value: { note: null } });
  });

  it('tarih ve saat hatalarını alan başına verir', () => {
    const r = validateAbsence({ ...ok, date: '31.02.2026', hours: '0' }, both);
    expect(r).toMatchObject({ ok: false, errors: { date: expect.any(String), hours: expect.any(String) } });
    for (const hours of ['', 'x', '-1', '25']) {
      expect(validateAbsence({ ...ok, hours }, both).ok).toBe(false);
    }
  });

  it('saati olmayan türü reddeder', () => {
    const allowed = allowedAbsenceTypes({ theoryHours: 3, practiceHours: 0 });
    expect(allowed).toEqual({ theory: true, practice: false });
    expect(validateAbsence({ ...ok, type: 'practice' }, allowed)).toMatchObject({
      ok: false,
      errors: { type: expect.any(String) },
    });
  });
});
