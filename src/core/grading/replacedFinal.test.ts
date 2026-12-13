import { replacedFinalId } from './replacedFinal';
import { comp } from './testUtils';

describe('replacedFinalId', () => {
  it('bütünleme yoksa null', () => {
    expect(replacedFinalId([comp('regular', 40, 55), comp('final', 60, 40)])).toBeNull();
  });

  it('bütünleme notu girilmemişse Final geçerli: null', () => {
    expect(replacedFinalId([comp('final', 60, 40), comp('makeup', 0, null)])).toBeNull();
  });

  it('bütünleme notu girilmişse (0 dahil) Final\'in id\'sini verir', () => {
    const final = comp('final', 60, 40);
    expect(replacedFinalId([comp('regular', 40, 55), final, comp('makeup', 0, 70)])).toBe(final.id);
    expect(replacedFinalId([final, comp('makeup', 0, 0)])).toBe(final.id);
  });

  it('Final girilmemiş olsa da bütünleme notu varsa Final yerine geçilmiş sayılır', () => {
    const final = comp('final', 60, null);
    expect(replacedFinalId([final, comp('makeup', 0, 70)])).toBe(final.id);
  });

  it('final yoksa bütünleme yok sayılır: null', () => {
    expect(replacedFinalId([comp('regular', 40, 55), comp('makeup', 0, 70)])).toBeNull();
  });

  it('yinelenen finalde motorun seçtiği (en güncel) satırı döndürür', () => {
    const eski = comp('final', 60, 10, { updatedAt: '2026-01-01T00:00:00.000Z' });
    const yeni = comp('final', 60, 80, { updatedAt: '2026-06-01T00:00:00.000Z' });
    expect(replacedFinalId([eski, yeni, comp('makeup', 0, 70)])).toBe(yeni.id);
  });
});
