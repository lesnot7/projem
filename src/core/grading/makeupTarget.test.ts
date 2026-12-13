import type { Slot } from './average';
import { computeMakeupTarget } from './makeupTarget';
import { course60 } from './testUtils';

const reg = (weight: number, score: number | null): Slot => ({ kind: 'regular', weight, score });
const fin = (weight: number, score: number | null): Slot => ({
  kind: 'final',
  weight,
  score,
  exam: 'final',
});

describe('computeMakeupTarget', () => {
  it('ortalama yetmedi: Final 40 → bütünlemeden en az 63,33', () => {
    const r = computeMakeupTarget(course60, [reg(40, 55), fin(60, 40)], 'fail', false);
    expect(r.value).toBeCloseTo(63.33, 2);
  });

  it('baraj altı (ortalama yeterli): hedef finalMinGrade ile sınırlanır', () => {
    // Vize 90, Final 45: ham hedef (60−36)/0,6 = 40 → baraj 50
    const r = computeMakeupTarget(course60, [reg(40, 90), fin(60, 45)], 'fail', false);
    expect(r.value).toBe(50);
  });

  it('durum fail değilse hesaplanmaz', () => {
    expect(computeMakeupTarget(course60, [reg(40, 55), fin(60, null)], 'pending', false).value).toBeNull();
    expect(computeMakeupTarget(course60, [reg(40, 70), fin(60, 70)], 'pass', false).value).toBeNull();
  });

  it('bütünleme girilmişse hesaplanmaz', () => {
    expect(computeMakeupTarget(course60, [reg(40, 55), fin(60, 10)], 'fail', true).value).toBeNull();
  });

  it('final girilmemişse hesaplanmaz', () => {
    expect(computeMakeupTarget(course60, [reg(40, 55), fin(60, null)], 'fail', false).value).toBeNull();
  });

  it('ulaşılamaz hedef: UNREACHABLE (makeup) uyarısı', () => {
    const r = computeMakeupTarget(course60, [reg(60, 0), fin(40, 10)], 'fail', false);
    expect(r.warnings).toContainEqual({ code: 'UNREACHABLE', exam: 'makeup' });
  });

  it('diğer bileşen boşsa ASSUMED_ZERO uyarısı', () => {
    const r = computeMakeupTarget(course60, [reg(40, null), fin(60, 40)], 'fail', false);
    expect(r.warnings).toContainEqual({ code: 'ASSUMED_ZERO' });
  });
});
