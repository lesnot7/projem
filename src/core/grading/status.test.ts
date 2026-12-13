import type { Slot } from './average';
import { computeStatus } from './status';
import { course60 } from './testUtils';

const reg = (weight: number, score: number | null): Slot => ({ kind: 'regular', weight, score });
const fin = (weight: number, score: number | null): Slot => ({ kind: 'final', weight, score, exam: 'final' });

describe('computeStatus', () => {
  it('ortalama ve baraj yeterli → pass', () => {
    const r = computeStatus(course60, [reg(40, 70), fin(60, 60)], 64, true);
    expect(r).toEqual({ status: 'pass', effectiveFinal: 60, belowFinalMin: false });
  });

  it('ortalama yetersiz → fail', () => {
    expect(computeStatus(course60, [reg(40, 55), fin(60, 40)], 46, true).status).toBe('fail');
  });

  it('yuvarlanmış 60 ≥ 60 geçer (ham 59,5)', () => {
    expect(computeStatus(course60, [reg(40, 65), fin(60, 55)], 60, true).status).toBe('pass');
  });

  it('yuvarlanmış 59 geçmez', () => {
    expect(computeStatus(course60, [reg(40, 65), fin(60, 55)], 59, true).status).toBe('fail');
  });

  it('ortalama yeterli ama final < baraj → fail', () => {
    const r = computeStatus(course60, [reg(40, 90), fin(60, 45)], 63, true);
    expect(r).toEqual({ status: 'fail', effectiveFinal: 45, belowFinalMin: true });
  });

  it('final tam baraja eşitse geçer', () => {
    expect(computeStatus(course60, [reg(40, 70), fin(60, 50)], 60, true).status).toBe('pass');
  });

  it('baraj altı kesin kayıp: başka bileşen boşken de fail', () => {
    const r = computeStatus(course60, [reg(40, null), fin(60, 45)], 45, false);
    expect(r.status).toBe('fail');
  });

  it('girilmemiş bileşen varken pending', () => {
    expect(computeStatus(course60, [reg(40, 55), fin(60, null)], 55, false)).toEqual({
      status: 'pending',
      effectiveFinal: null,
      belowFinalMin: false,
    });
  });

  it('hiçbir şey girilmediyse pending', () => {
    expect(computeStatus(course60, [reg(40, null), fin(60, null)], null, false).status).toBe('pending');
  });

  it('finalMinGrade yoksa baraj kontrolü yapılmaz', () => {
    const c = { passingGrade: 60, finalMinGrade: null };
    expect(computeStatus(c, [reg(40, 100), fin(60, 40)], 64, true).status).toBe('pass');
  });

  it('final bileşeni yoksa baraj yok, ortalamaya bakılır', () => {
    const r = computeStatus(course60, [reg(100, 70)], 70, true);
    expect(r).toEqual({ status: 'pass', effectiveFinal: null, belowFinalMin: false });
  });

  it('final notu 0 girilmiş sayılır ve baraj altıdır', () => {
    expect(computeStatus(course60, [reg(40, 100), fin(60, 0)], 40, true).belowFinalMin).toBe(true);
  });
});
