import { parseNumber } from './parseNumber';

describe('parseNumber', () => {
  it.each([
    ['4', 4],
    ['2.5', 2.5],
    ['2,5', 2.5],
    [' 7 ', 7],
    ['0', 0],
    ['.5', 0.5],
    ['5.', 5],
    ['-1', -1],
  ])('%p → %p', (text, expected) => {
    expect(parseNumber(text)).toBe(expected);
  });

  it.each(['', '   ', 'abc', '1,2,3', '1.2.3', '2 5', '--1', '1e3', ','])(
    'geçersiz metin %p → NaN',
    (text) => {
      expect(Number.isNaN(parseNumber(text))).toBe(true);
    },
  );
});
