import type { GradeComponent } from '../../../types/entities';
import { assertCreatable, assertValues, toGrading } from '../componentRules';
import { ComponentRuleError } from '../types';

function row(kind: GradeComponent['kind'], over: Partial<GradeComponent> = {}): GradeComponent {
  return {
    id: `r-${Math.random()}`, createdAt: null, updatedAt: '2026-01-01T00:00:00.000Z', deletedAt: null,
    courseId: 'c1', name: kind, weight: kind === 'makeup' ? 0 : 50, score: null, kind, ...over,
  };
}
const codeOf = (fn: () => void): string | undefined => {
  try { fn(); } catch (e) { return (e as ComponentRuleError).code; }
  return undefined;
};

describe('toGrading', () => {
  it('yalnızca hesap alanlarını taşır', () => {
    const r = row('final');
    expect(toGrading(r)).toEqual({
      id: r.id, name: 'final', kind: 'final', weight: 50, score: null, updatedAt: r.updatedAt,
    });
  });
});

describe('assertCreatable', () => {
  const ok = { kind: 'regular' as const, weight: 40, score: null };

  it('geçerli ekleme sessizce geçer', () => {
    expect(() => assertCreatable([], ok)).not.toThrow();
    expect(() => assertCreatable([row('final')], { kind: 'makeup', weight: 0, score: 70 })).not.toThrow();
  });

  it('ikinci final DUPLICATE_FINAL', () => {
    expect(codeOf(() => assertCreatable([row('final')], { ...ok, kind: 'final' }))).toBe('DUPLICATE_FINAL');
  });

  it('ikinci makeup DUPLICATE_MAKEUP', () => {
    const existing = [row('final'), row('makeup')];
    expect(codeOf(() => assertCreatable(existing, { ...ok, kind: 'makeup' }))).toBe('DUPLICATE_MAKEUP');
  });

  it('final yokken makeup MAKEUP_WITHOUT_FINAL', () => {
    expect(codeOf(() => assertCreatable([row('regular')], { ...ok, kind: 'makeup' }))).toBe('MAKEUP_WITHOUT_FINAL');
  });

  it('aralık dışı not ve ağırlık', () => {
    expect(codeOf(() => assertCreatable([], { ...ok, score: 101 }))).toBe('INVALID_SCORE');
    expect(codeOf(() => assertCreatable([], { ...ok, weight: -1 }))).toBe('INVALID_WEIGHT');
  });

  it('eski yinelenen final, regular eklemeyi engellemez', () => {
    expect(() => assertCreatable([row('final'), row('final')], ok)).not.toThrow();
  });
});

describe('assertValues', () => {
  it('uçlar ve boş yama geçer', () => {
    expect(() => assertValues({})).not.toThrow();
    expect(() => assertValues({ weight: 100, score: 0 })).not.toThrow();
    expect(() => assertValues({ score: null })).not.toThrow();
  });

  it('aralık dışı değerler reddedilir', () => {
    expect(codeOf(() => assertValues({ score: -0.1 }))).toBe('INVALID_SCORE');
    expect(codeOf(() => assertValues({ weight: 100.1 }))).toBe('INVALID_WEIGHT');
    expect(codeOf(() => assertValues({ score: NaN }))).toBe('INVALID_SCORE');
  });
});

describe('ComponentRuleError', () => {
  it('Türkçe mesaj ve kod taşır', () => {
    const e = new ComponentRuleError('DUPLICATE_FINAL');
    expect(e.message).toBe('Bir derste en fazla bir Final bileşeni olabilir.');
    expect(e.code).toBe('DUPLICATE_FINAL');
    expect(e).toBeInstanceOf(Error);
  });
});
