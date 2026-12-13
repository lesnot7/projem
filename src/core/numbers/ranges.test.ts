import { PERCENT_MAX, PERCENT_MIN, isFiniteNumber, isPercent } from './ranges';

describe('isFiniteNumber', () => {
  it.each([0, -1, 2.5, 1e9])('%p sayıdır', (v) => expect(isFiniteNumber(v)).toBe(true));
  it.each([NaN, Infinity, -Infinity, '1', null, undefined, {}])('%p sayı değildir', (v) =>
    expect(isFiniteNumber(v)).toBe(false),
  );
});

describe('isPercent', () => {
  it('sınır değerler', () => {
    expect([PERCENT_MIN, PERCENT_MAX]).toEqual([0, 100]);
    expect(isPercent(0)).toBe(true);
    expect(isPercent(100)).toBe(true);
    expect(isPercent(50.5)).toBe(true);
    expect(isPercent(-0.0001)).toBe(false);
    expect(isPercent(100.0001)).toBe(false);
  });

  it.each([NaN, Infinity, -Infinity, '50', null, undefined])('geçersiz %p', (v) =>
    expect(isPercent(v)).toBe(false),
  );
});
