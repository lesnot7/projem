import { calculateGrade } from './calculateGrade';
import { comp, course60 } from './testUtils';

describe('Kabul örneği 1 — Veri Yapıları (Vize %40 = 55, Final %60, Bütünleme)', () => {
  const vize = comp('regular', 40, 55);

  it('final boş: ortalama 55, Henüz belli değil, finalden en az 63,33', () => {
    const r = calculateGrade(course60, [vize, comp('final', 60, null), comp('makeup', 0, null)]);
    expect(r.average).toBe(55);
    expect(r.rounded).toBe(55);
    expect(r.status).toBe('pending');
    expect(r.target).toBeCloseTo(63.33, 2);
    expect(r.makeupTarget).toBeNull();
    expect(r.warnings).toEqual([]);
  });

  it('final = 40: ortalama 46, Kaldı, bütünlemeden en az 63,33', () => {
    const r = calculateGrade(course60, [vize, comp('final', 60, 40), comp('makeup', 0, null)]);
    expect(r.average).toBe(46);
    expect(r.status).toBe('fail');
    expect(r.target).toBeNull();
    expect(r.makeupTarget).toBeCloseTo(63.33, 2);
    expect(r.warnings).toEqual([{ code: 'FINAL_MIN_FAILED' }]); // 40 < 50 baraj
  });

  it('bütünleme = 70: ortalama 64, Geçti', () => {
    const r = calculateGrade(course60, [vize, comp('final', 60, 40), comp('makeup', 0, 70)]);
    expect(r.average).toBe(64);
    expect(r.rounded).toBe(64);
    expect(r.status).toBe('pass');
    expect(r.effectiveFinal).toBe(70);
    expect(r.target).toBeNull();
    expect(r.makeupTarget).toBeNull();
  });
});

describe('Kabul örneği 2 — Algoritma Analizi (Vize %40 = 90, Final %60 = 45)', () => {
  it('ortalama 63 ama final 45 < 50: Kaldı, baraj uyarısı', () => {
    const r = calculateGrade(course60, [comp('regular', 40, 90), comp('final', 60, 45)]);
    expect(r.average).toBe(63);
    expect(r.rounded).toBe(63);
    expect(r.status).toBe('fail');
    expect(r.warnings).toContainEqual({ code: 'FINAL_MIN_FAILED' });
    expect(r.makeupTarget).toBe(50); // ham (60−36)/0,6 = 40 → baraj 50
  });
});

describe('Kabul örneği 3 — Veritabanı Sistemleri (Vize %30 = 65, Ödev %10, Final %60 = 50)', () => {
  const vize = comp('regular', 30, 65);
  const final = comp('final', 60, 50);

  it('ödev boş: girilen ağırlık üzerinden ortalama 55, Henüz belli değil', () => {
    const r = calculateGrade(course60, [vize, comp('regular', 10, null), final]);
    expect(r.average).toBe(55);
    expect(r.status).toBe('pending');
    expect(r.target).toBeNull(); // final girilmiş; hedef yalnızca boş final için
  });

  it('ödev = 100: ham 59,5 → 60, final 50 ≥ 50: Geçti', () => {
    const r = calculateGrade(course60, [vize, comp('regular', 10, 100), final]);
    expect(r.average).toBe(59.5);
    expect(r.rounded).toBe(60);
    expect(r.status).toBe('pass');
    expect(r.warnings).toEqual([]);
  });
});

describe('calculateGrade — motor davranışı', () => {
  it('yinelenen finalde en güncel satır kullanılır ve DUPLICATE_KIND eklenir', () => {
    const eski = comp('final', 60, 10, { updatedAt: '2026-01-01T00:00:00.000Z' });
    const yeni = comp('final', 60, 80, { updatedAt: '2026-06-01T00:00:00.000Z' });
    const r = calculateGrade(course60, [comp('regular', 40, 50), eski, yeni]);
    expect(r.effectiveFinal).toBe(80);
    expect(r.average).toBe(68);
    expect(r.warnings).toContainEqual({ code: 'DUPLICATE_KIND' });
  });

  it('ağırlık toplamı ≠ 100: WEIGHT_SUM uyarısı, hedef kapalı, normalize yok', () => {
    const r = calculateGrade(course60, [comp('regular', 30, 55), comp('final', 60, null)]);
    expect(r.warnings).toContainEqual({ code: 'WEIGHT_SUM', weightSum: 90, enteredWeight: 30 });
    expect(r.target).toBeNull();
  });

  it('yalnızca Vize %30 = 60 girildi (final eklenmedi): ortalama 60, Henüz belli değil, Kaldı değil', () => {
    const r = calculateGrade(course60, [comp('regular', 30, 60)]);
    expect(r.average).toBe(60);
    expect(r.status).toBe('pending');
    expect(r.warnings).toContainEqual({ code: 'WEIGHT_SUM', weightSum: 30, enteredWeight: 30 });
    expect(r.target).toBeNull();
  });

  it('toplam > 100 (60+60): pending ve WEIGHT_SUM uyarısı', () => {
    const r = calculateGrade(course60, [comp('regular', 60, 100), comp('final', 60, 100)]);
    expect(r.status).toBe('pending');
    expect(r.warnings).toContainEqual({ code: 'WEIGHT_SUM', weightSum: 120, enteredWeight: 120 });
  });

  it('toplam ≠ 100 olsa da final baraj altındaysa kesin Kaldı', () => {
    const r = calculateGrade(course60, [comp('regular', 30, 100), comp('final', 40, 45)]);
    expect(r.status).toBe('fail');
    expect(r.warnings).toContainEqual({ code: 'FINAL_MIN_FAILED' });
  });

  it('girilmemiş diğer bileşen: hedefte ASSUMED_ZERO', () => {
    const r = calculateGrade(course60, [comp('regular', 40, null), comp('final', 60, null)]);
    expect(r.target).toBeCloseTo(100, 5);
    expect(r.warnings).toContainEqual({ code: 'ASSUMED_ZERO' });
  });

  it('hedef > 100: UNREACHABLE (final)', () => {
    const r = calculateGrade(course60, [comp('regular', 60, 0), comp('final', 40, null)]);
    expect(r.target).toBeCloseTo(150, 5);
    expect(r.warnings).toContainEqual({ code: 'UNREACHABLE', exam: 'final' });
  });

  it('geçme notu garanti ve baraj yok: GUARANTEED', () => {
    const c = { passingGrade: 60, finalMinGrade: null };
    const r = calculateGrade(c, [comp('regular', 60, 100), comp('final', 40, null)]);
    expect(r.target).toBeNull();
    expect(r.warnings).toContainEqual({ code: 'GUARANTEED' });
  });

  it('makeup final\'den düşük olsa da yerine geçer', () => {
    const r = calculateGrade(course60, [comp('final', 100, 90), comp('makeup', 0, 20)]);
    expect(r.effectiveFinal).toBe(20);
    expect(r.status).toBe('fail');
  });

  it('aralık dışı not: hesaplanmaz, INVALID_INPUT', () => {
    const r = calculateGrade(course60, [comp('regular', 100, 120)]);
    expect(r.status).toBe('pending');
    expect(r.average).toBeNull();
    expect(r.warnings).toEqual([{ code: 'INVALID_INPUT' }]);
  });

  it('bileşen yok: pending, uyarı yok', () => {
    const r = calculateGrade(course60, []);
    expect(r).toEqual({
      average: null,
      rounded: null,
      status: 'pending',
      effectiveFinal: null,
      target: null,
      makeupTarget: null,
      warnings: [],
    });
  });
});
