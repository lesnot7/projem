import { parseMinutes, PRESETS, suggestedNext } from './presets';

describe('parseMinutes', () => {
  it('1–180 arası tam sayıyı kabul eder', () => {
    expect(parseMinutes('25')).toEqual({ ok: true, value: 25 });
    expect(parseMinutes(' 1 ')).toEqual({ ok: true, value: 1 });
    expect(parseMinutes('180')).toEqual({ ok: true, value: 180 });
  });
  it('0, 181, ondalık, boş ve sayı olmayanı reddeder', () => {
    for (const t of ['0', '181', '25,5', '', 'abc', '-5']) expect(parseMinutes(t).ok).toBe(false);
  });
});

describe('PRESETS / suggestedNext', () => {
  it('hazır süreler 25/5 ve 50/10', () => {
    expect(PRESETS.map((p) => [p.workMin, p.breakMin])).toEqual([[25, 5], [50, 10]]);
  });
  it('çalışmadan sonra mola, moladan sonra çalışma önerilir', () => {
    expect(suggestedNext('work')).toBe('break');
    expect(suggestedNext('break')).toBe('work');
  });
});
