import { formatNumber } from './formatNumber';
import { parseNumber } from './parseNumber';

describe('formatNumber', () => {
  it.each([
    [4, '4'],
    [0, '0'],
    [2.5, '2,5'],
    [72.5, '72,5'],
    [72.456, '72,46'],
    [0.004, '0'],
    [-2.5, '-2,5'],
    [100, '100'],
    [1234567.5, '1234567,5'],
  ])('%p → %p', (value, expected) => {
    expect(formatNumber(value)).toBe(expected);
  });

  it('-0 için "0" yazar', () => {
    expect(formatNumber(-0)).toBe('0');
    expect(formatNumber(-0.001)).toBe('0');
  });

  it('basamak sayısı parametresi uygulanır', () => {
    expect(formatNumber(2.456, 1)).toBe('2,5');
    expect(formatNumber(2.456, 0)).toBe('2');
    expect(formatNumber(2.456, 3)).toBe('2,456');
  });

  it.each([NaN, Infinity, -Infinity])('sonlu olmayan %p → boş metin', (value) => {
    expect(formatNumber(value)).toBe('');
  });

  it.each([0, 4, 2.5, 72.25, -3.5])('parseNumber ile geri okunur (%p)', (value) => {
    expect(parseNumber(formatNumber(value))).toBe(value);
  });
});
