import { comp } from './testUtils';
import { hasValueErrors, validateComponents } from './validateComponents';

const codes = (r: ReturnType<typeof validateComponents>) => (r.ok ? [] : r.errors.map((e) => e.code));

describe('validateComponents', () => {
  it('geçerli ders: regular + final + makeup', () => {
    const r = validateComponents([comp('regular', 40, 55), comp('final', 60, null), comp('makeup', 0, 70)]);
    expect(r).toEqual({ ok: true });
  });

  it('boş liste geçerlidir', () => {
    expect(validateComponents([])).toEqual({ ok: true });
  });

  it('1\'den fazla final reddedilir', () => {
    const r = validateComponents([comp('final', 30, null), comp('final', 30, null)]);
    expect(codes(r)).toEqual(['DUPLICATE_FINAL']);
  });

  it('1\'den fazla makeup reddedilir', () => {
    const r = validateComponents([comp('final', 60, null), comp('makeup', 0, null), comp('makeup', 0, null)]);
    expect(codes(r)).toEqual(['DUPLICATE_MAKEUP']);
  });

  it('final yokken makeup reddedilir ve bileşeni işaret eder', () => {
    const m = comp('makeup', 0, 50);
    const r = validateComponents([comp('regular', 100, 50), m]);
    expect(r).toEqual({ ok: false, errors: [{ code: 'MAKEUP_WITHOUT_FINAL', componentId: m.id }] });
  });

  it.each([-1, 100.5, NaN, Infinity])('aralık dışı not %s reddedilir', (score) => {
    const c = comp('regular', 100, score);
    expect(validateComponents([c])).toEqual({
      ok: false,
      errors: [{ code: 'INVALID_SCORE', componentId: c.id }],
    });
  });

  it('uçlar (0 ve 100) geçerlidir; null not geçerlidir', () => {
    expect(validateComponents([comp('regular', 0, 0), comp('regular', 100, 100), comp('regular', 0, null)])).toEqual({
      ok: true,
    });
  });

  it('aralık dışı ağırlık reddedilir', () => {
    const c = comp('regular', 101, 50);
    expect(codes(validateComponents([c]))).toEqual(['INVALID_WEIGHT']);
  });

  it('ağırlık toplamı ≠ 100 hata değildir', () => {
    expect(validateComponents([comp('regular', 30, 50)])).toEqual({ ok: true });
  });

  it('hasValueErrors yalnızca değer hatalarında true', () => {
    expect(hasValueErrors(validateComponents([comp('final', 1, null), comp('final', 1, null)]))).toBe(false);
    expect(hasValueErrors(validateComponents([comp('regular', 100, 101)]))).toBe(true);
    expect(hasValueErrors({ ok: true })).toBe(false);
  });
});
