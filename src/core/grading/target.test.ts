import type { Slot } from './average';
import { computeTarget } from './target';
import { course60 } from './testUtils';

const reg = (weight: number, score: number | null): Slot => ({ kind: 'regular', weight, score });
const fin = (weight: number, score: number | null = null): Slot => ({
  kind: 'final',
  weight,
  score,
  exam: 'final',
});

describe('computeTarget', () => {
  it('Veri Yapıları: (60 − 22) / 0,60 ≈ 63,33; ham sayı döner', () => {
    const r = computeTarget(course60, [reg(40, 55), fin(60)], 'final');
    expect(r.value).toBeCloseTo(63.33, 2);
    expect(r.value).not.toBe(63);
    expect(r.warnings).toEqual([]);
  });

  it('girilmemiş diğer bileşen 0 varsayılır ve uyarı verilir (Veritabanı: 67,5)', () => {
    const r = computeTarget(course60, [reg(30, 65), reg(10, null), fin(60)], 'final');
    expect(r.value).toBeCloseTo(67.5, 5);
    expect(r.warnings).toEqual([{ code: 'ASSUMED_ZERO' }]);
  });

  it('hedef finalMinGrade altındaysa baraj kazanır', () => {
    const r = computeTarget(course60, [reg(40, 100), fin(60)], 'final'); // ham 33,33
    expect(r.value).toBe(50);
  });

  it('baraj yoksa ham hedef döner', () => {
    const c = { passingGrade: 60, finalMinGrade: null };
    expect(computeTarget(c, [reg(40, 100), fin(60)], 'final').value).toBeCloseTo(33.33, 2);
  });

  it('hedef > 100 → UNREACHABLE (sınav etiketiyle)', () => {
    const r = computeTarget(course60, [reg(60, 0), fin(40)], 'makeup'); // 60 / 0,4 = 150
    expect(r.value).toBeCloseTo(150, 5);
    expect(r.warnings).toContainEqual({ code: 'UNREACHABLE', exam: 'makeup' });
  });

  it('hedef tam 100 ise ulaşılabilir', () => {
    const r = computeTarget(course60, [reg(40, 0), fin(60)], 'final'); // 60/0,6 = 100
    expect(r.value).toBe(100);
    expect(r.warnings).toEqual([]);
  });

  it('hedef ≤ 0 ve baraj yok → GUARANTEED, değer null', () => {
    const c = { passingGrade: 60, finalMinGrade: null };
    const r = computeTarget(c, [reg(60, 100), fin(40)], 'final'); // (60−60)/0,4 = 0
    expect(r).toEqual({ value: null, warnings: [{ code: 'GUARANTEED' }] });
  });

  it('hedef ≤ 0 ve baraj var → baraj notu döner', () => {
    const r = computeTarget(course60, [reg(60, 100), fin(40)], 'final');
    expect(r.value).toBe(50);
    expect(r.warnings).toEqual([]);
  });

  it('ağırlık toplamı ≠ 100 → hesap yok', () => {
    expect(computeTarget(course60, [reg(30, 55), fin(60)], 'final')).toEqual({ value: null, warnings: [] });
  });

  it('final dilimi yoksa ya da ağırlığı 0 ise null', () => {
    expect(computeTarget(course60, [reg(100, 50)], 'final').value).toBeNull();
    expect(computeTarget(course60, [reg(100, 50), fin(0)], 'final').value).toBeNull();
  });

  it('kayan nokta: 0,1+0,2 benzeri ağırlıklarda toplam 100 sayılır', () => {
    const r = computeTarget(course60, [reg(10, 50), reg(20, 50), reg(10, 50), fin(60)], 'final');
    expect(r.value).not.toBeNull();
  });
});
