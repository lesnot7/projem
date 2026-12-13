import { availableKinds, deleteCascadesToMakeup, parseScoreInput } from './componentRules';
import type { ComponentKind } from './kind';

const c = (id: string, kind: ComponentKind) => ({ id, kind });

describe('availableKinds', () => {
  it('boş derste yalnızca regular ve final açık', () => {
    expect(availableKinds([])).toEqual({ regular: true, final: true, makeup: false });
  });

  it('yalnızca regular varsa makeup kapalı', () => {
    expect(availableKinds([c('a', 'regular')])).toEqual({ regular: true, final: true, makeup: false });
  });

  it('final varsa final kapanır, makeup açılır', () => {
    expect(availableKinds([c('a', 'final')])).toEqual({ regular: true, final: false, makeup: true });
  });

  it('final ve makeup varsa ikisi de kapalı', () => {
    expect(availableKinds([c('a', 'final'), c('b', 'makeup')])).toEqual({
      regular: true,
      final: false,
      makeup: false,
    });
  });
});

describe('deleteCascadesToMakeup', () => {
  it('son final silinirken aktif makeup varsa true', () => {
    const all = [c('v', 'regular'), c('f', 'final'), c('m', 'makeup')];
    expect(deleteCascadesToMakeup(c('f', 'final'), all)).toBe(true);
  });

  it('makeup yoksa false', () => {
    expect(deleteCascadesToMakeup(c('f', 'final'), [c('f', 'final')])).toBe(false);
  });

  it('başka aktif final kalıyorsa false (merge kaynaklı yinelenen final)', () => {
    const all = [c('f1', 'final'), c('f2', 'final'), c('m', 'makeup')];
    expect(deleteCascadesToMakeup(c('f1', 'final'), all)).toBe(false);
  });

  it('final olmayan bileşen için false', () => {
    const all = [c('v', 'regular'), c('f', 'final'), c('m', 'makeup')];
    expect(deleteCascadesToMakeup(c('v', 'regular'), all)).toBe(false);
    expect(deleteCascadesToMakeup(c('m', 'makeup'), all)).toBe(false);
  });
});

describe('parseScoreInput', () => {
  it('boş ve boşluk → null (girilmedi)', () => {
    expect(parseScoreInput('')).toEqual({ ok: true, value: null });
    expect(parseScoreInput('   ')).toEqual({ ok: true, value: null });
  });

  it('0 → 0 (sıfır not), null değil', () => {
    expect(parseScoreInput('0')).toEqual({ ok: true, value: 0 });
  });

  it('ondalık virgül ve nokta kabul edilir', () => {
    expect(parseScoreInput('72,5')).toEqual({ ok: true, value: 72.5 });
    expect(parseScoreInput('72.5')).toEqual({ ok: true, value: 72.5 });
  });

  it('uçlar dahil 0–100; dışı ve sayı olmayan hata', () => {
    expect(parseScoreInput('100')).toEqual({ ok: true, value: 100 });
    expect(parseScoreInput('100,1')).toEqual({ ok: false });
    expect(parseScoreInput('-1')).toEqual({ ok: false });
    expect(parseScoreInput('abc')).toEqual({ ok: false });
  });
});
