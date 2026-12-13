import { defaultNewName, DEFAULT_COMPONENTS } from './defaultComponents';
import { validateComponents } from './validateComponents';

describe('DEFAULT_COMPONENTS', () => {
  it('ağırlık toplamı 100, bir final, notlar boş', () => {
    expect(DEFAULT_COMPONENTS.reduce((s, c) => s + c.weight, 0)).toBe(100);
    expect(DEFAULT_COMPONENTS.filter((c) => c.kind === 'final')).toHaveLength(1);
    expect(DEFAULT_COMPONENTS.every((c) => c.score === null)).toBe(true);
  });

  it('kind kurallarından geçer', () => {
    const comps = DEFAULT_COMPONENTS.map((c, i) => ({ ...c, id: String(i), updatedAt: '2026-01-01T00:00:00.000Z' }));
    expect(validateComponents(comps).ok).toBe(true);
  });
});

describe('defaultNewName', () => {
  it('türe göre ad verir', () => {
    expect(defaultNewName('regular')).toBe('Sınav');
    expect(defaultNewName('final')).toBe('Final');
    expect(defaultNewName('makeup')).toBe('Bütünleme');
  });
});
