import { calculateGrade } from './calculateGrade';
import { averageText, statusLabel, targetLines } from './resultText';
import { comp, course60 } from './testUtils';

const vize = (score: number | null, weight = 40) => comp('regular', weight, score);

describe('statusLabel', () => {
  it('üç durumu Türkçe yazar', () => {
    expect(statusLabel('pass')).toBe('Geçti');
    expect(statusLabel('fail')).toBe('Kaldı');
    expect(statusLabel('pending')).toBe('Henüz belli değil');
  });
});

describe('averageText', () => {
  it('tam sayıysa tek sayı, yuvarlanmamış değer farklıysa o da gösterilir, yoksa tire', () => {
    expect(averageText({ average: 64, rounded: 64 })).toBe('64');
    expect(averageText({ average: 59.5, rounded: 60 })).toBe('60 (59,5 yuvarlandı)');
    expect(averageText({ average: null, rounded: null })).toBe('—');
  });
});

describe('Kabul örnekleri (metin düzeyi)', () => {
  it('1: final boş → ort. 55, "Henüz belli değil", finalden en az 63,33', () => {
    const r = calculateGrade(course60, [vize(55), comp('final', 60, null), comp('makeup', 0, null)]);
    expect(averageText(r)).toBe('55');
    expect(statusLabel(r.status)).toBe('Henüz belli değil');
    expect(targetLines(r)).toEqual(['Finalden en az 63,33 almalısın']);
  });

  it('1: final 40 → ort. 46, "Kaldı", bütünlemeden en az 63,33', () => {
    const r = calculateGrade(course60, [vize(55), comp('final', 60, 40), comp('makeup', 0, null)]);
    expect(averageText(r)).toBe('46');
    expect(statusLabel(r.status)).toBe('Kaldı');
    expect(targetLines(r)).toEqual(['Bütünlemeden en az 63,33 almalısın']);
  });

  it('1: bütünleme 70 → ort. 64, "Geçti", hedef satırı yok', () => {
    const r = calculateGrade(course60, [vize(55), comp('final', 60, 40), comp('makeup', 0, 70)]);
    expect(averageText(r)).toBe('64');
    expect(statusLabel(r.status)).toBe('Geçti');
    expect(targetLines(r)).toEqual([]);
  });

  it('3: ödev boş → ort. 55; ödev 100 → 59,5 → "60 (59,5 yuvarlandı)", Geçti', () => {
    const odev = (s: number | null) => comp('regular', 10, s);
    const a = calculateGrade(course60, [vize(65, 30), odev(null), comp('final', 60, 50)]);
    expect(averageText(a)).toBe('55');
    expect(statusLabel(a.status)).toBe('Henüz belli değil');
    const b = calculateGrade(course60, [vize(65, 30), odev(100), comp('final', 60, 50)]);
    expect(averageText(b)).toBe('60 (59,5 yuvarlandı)');
    expect(statusLabel(b.status)).toBe('Geçti');
  });
});

describe('targetLines: GUARANTEED ve baraj', () => {
  const finalPending = [vize(100, 70), comp('final', 30, null)];

  it('baraj yok ve hedef ≤ 0 → satır yok (GUARANTEED uyarıda)', () => {
    const r = calculateGrade({ passingGrade: 60, finalMinGrade: null }, finalPending);
    expect(r.warnings.some((w) => w.code === 'GUARANTEED')).toBe(true);
    expect(targetLines(r)).toEqual([]);
  });

  it('hedef ≤ 0 ama baraj var → GUARANTEED yok, "en az <baraj>" satırı', () => {
    const r = calculateGrade(course60, finalPending); // baraj 50
    expect(r.warnings.some((w) => w.code === 'GUARANTEED')).toBe(false);
    expect(targetLines(r)).toEqual(['Finalden en az 50 almalısın']);
  });

  it('hedef > 100 → sayı yazılmaz (UNREACHABLE uyarısı söyler)', () => {
    const r = calculateGrade(course60, [vize(10, 70), comp('final', 30, null)]);
    expect(r.warnings.some((w) => w.code === 'UNREACHABLE')).toBe(true);
    expect(targetLines(r)).toEqual([]);
  });
});
