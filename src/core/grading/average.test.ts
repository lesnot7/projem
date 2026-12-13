import { computeAverage, effectiveSlots, resolveComponents } from './average';
import { comp } from './testUtils';

const slotsOf = (...c: Parameters<typeof resolveComponents>[0]) => effectiveSlots(resolveComponents(c));

describe('resolveComponents', () => {
  it('yinelenen finalde updatedAt en güncel olan seçilir ve uyarı eklenir', () => {
    const eski = comp('final', 60, 10, { updatedAt: '2026-01-01T00:00:00.000Z' });
    const yeni = comp('final', 60, 80, { updatedAt: '2026-02-01T00:00:00.000Z' });
    const r = resolveComponents([yeni, eski]);
    expect(r.final).toBe(yeni);
    expect(r.warnings).toEqual([{ code: 'DUPLICATE_KIND' }]);
  });

  it('yinelenen makeup için de en güncel seçilir', () => {
    const a = comp('makeup', 0, 10, { updatedAt: '2026-03-01T00:00:00.000Z' });
    const b = comp('makeup', 0, 90, { updatedAt: '2026-01-01T00:00:00.000Z' });
    const r = resolveComponents([comp('final', 60, 40), a, b]);
    expect(r.makeup).toBe(a);
    expect(r.warnings).toEqual([{ code: 'DUPLICATE_KIND' }]);
  });

  it('final yokken makeup yok sayılır ve uyarı verilir', () => {
    const r = resolveComponents([comp('regular', 100, 50), comp('makeup', 0, 70)]);
    expect(r.makeup).toBeNull();
    expect(r.warnings).toEqual([{ code: 'MAKEUP_WITHOUT_FINAL' }]);
  });

  it('yinelenme yoksa uyarı yok', () => {
    expect(resolveComponents([comp('regular', 40, 55), comp('final', 60, null)]).warnings).toEqual([]);
  });
});

describe('effectiveSlots', () => {
  it('makeup girilmişse final yerine geçer ve final ağırlığını devralır', () => {
    const s = slotsOf(comp('regular', 40, 55), comp('final', 60, 40), comp('makeup', 0, 70));
    expect(s[1]).toEqual({ kind: 'final', weight: 60, score: 70, exam: 'makeup' });
  });

  it('makeup, final\'den düşük olsa da yerine geçer', () => {
    const s = slotsOf(comp('final', 100, 90), comp('makeup', 0, 10));
    expect(s[0].score).toBe(10);
  });

  it('makeup boşsa final kullanılır', () => {
    const s = slotsOf(comp('final', 60, 40), comp('makeup', 0, null));
    expect(s[0]).toEqual({ kind: 'final', weight: 60, score: 40, exam: 'final' });
  });

  it('makeup ağırlığı hesaba girmez', () => {
    const s = slotsOf(comp('regular', 40, 55), comp('final', 60, null), comp('makeup', 25, null));
    expect(s).toHaveLength(2);
  });
});

describe('computeAverage', () => {
  it('tam giriş: Σ(not·ağırlık)/100', () => {
    const info = computeAverage(slotsOf(comp('regular', 40, 55), comp('final', 60, 40)));
    expect(info).toEqual({ average: 46, weightSum: 100, enteredWeight: 100, complete: true });
  });

  it('eksik giriş: girilen ağırlığa bölünür (Vize 55 %40 → 55)', () => {
    const info = computeAverage(slotsOf(comp('regular', 40, 55), comp('final', 60, null)));
    expect(info.average).toBe(55);
    expect(info.complete).toBe(false);
  });

  it('hiçbiri girilmediyse null', () => {
    expect(computeAverage(slotsOf(comp('regular', 40, null), comp('final', 60, null))).average).toBeNull();
  });

  it('dilim yoksa null ve complete false', () => {
    expect(computeAverage([])).toEqual({ average: null, weightSum: 0, enteredWeight: 0, complete: false });
  });

  it('0 notu girilmiş sayılır', () => {
    const info = computeAverage(slotsOf(comp('regular', 50, 0), comp('final', 50, 100)));
    expect(info.average).toBe(50);
    expect(info.complete).toBe(true);
  });

  it('tüm notlar girilmiş ama toplam < 100: tamam sayılmaz, girilen ağırlığa bölünür', () => {
    const info = computeAverage(slotsOf(comp('regular', 40, 100), comp('final', 40, 50)));
    expect(info).toEqual({ average: 75, weightSum: 80, enteredWeight: 80, complete: false });
  });

  it('yalnızca Vize %30 = 60 girildi: ortalama 60 (18 değil), tamam değil', () => {
    const info = computeAverage(slotsOf(comp('regular', 30, 60)));
    expect(info).toEqual({ average: 60, weightSum: 30, enteredWeight: 30, complete: false });
  });

  it('toplam > 100: tamam sayılmaz', () => {
    const info = computeAverage(slotsOf(comp('regular', 60, 100), comp('final', 60, 100)));
    expect(info.weightSum).toBe(120);
    expect(info.complete).toBe(false);
  });

  it('kayan nokta stabilize edilir (Ödev 100 → 59,5)', () => {
    const info = computeAverage(slotsOf(comp('regular', 30, 65), comp('regular', 10, 100), comp('final', 60, 50)));
    expect(info.average).toBe(59.5);
  });

  it('yalnızca ağırlığı 0 olanlar girilmişse null', () => {
    expect(computeAverage(slotsOf(comp('regular', 0, 50), comp('final', 100, null))).average).toBeNull();
  });
});
