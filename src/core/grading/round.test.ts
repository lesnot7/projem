import { roundHalfUp, stabilize } from './round';

describe('stabilize', () => {
  it('kayan nokta gürültüsünü giderir', () => {
    expect(0.1 + 0.2).not.toBe(0.3);
    expect(stabilize(0.1 + 0.2)).toBe(0.3);
  });

  it('9 ondalığı korur', () => {
    expect(stabilize(63.333333333333)).toBe(63.333333333);
  });
});

describe('roundHalfUp', () => {
  it.each([
    [59.5, 60],
    [59.49, 59],
    [59.51, 60],
    [0, 0],
    [0.5, 1],
    [0.49, 0],
    [100, 100],
    [54.5, 55],
    [55.5, 56],
  ])('%s → %s', (x, expected) => {
    expect(roundHalfUp(x)).toBe(expected);
  });

  it('gürültülü sınır değeri yukarı yuvarlanır', () => {
    expect(roundHalfUp(59.49999999999999)).toBe(60);
    expect(roundHalfUp((59.5 * 0.9) / 0.9)).toBe(60);
  });

  it('gerçek sınır altı (59,4999) aşağı yuvarlanır', () => {
    expect(roundHalfUp(59.4999)).toBe(59);
  });

  it('ağırlıklı toplam ürünü: 65·0,3 + 100·0,1 + 50·0,6 = 59,5 → 60', () => {
    expect(roundHalfUp(65 * 0.3 + 100 * 0.1 + 50 * 0.6)).toBe(60);
  });
});
