import { scrollTargetY } from '../scrollTargetY';

const base = { scrollY: 100, viewportHeight: 400 };

describe('scrollTargetY', () => {
  it('görünür alanda kaydırma konumunu değiştirmez', () => {
    expect(scrollTargetY({ ...base, fieldTop: 200, fieldBottom: 260 })).toBe(100);
  });

  it('altta kalan alanı margin ile görünür aralığın altına hizalar', () => {
    // alt = 700 + 16; hedef = 716 - 400
    expect(scrollTargetY({ ...base, fieldTop: 640, fieldBottom: 700 })).toBe(316);
  });

  it('üstte kalan alanı margin ile üste hizalar', () => {
    expect(scrollTargetY({ ...base, fieldTop: 60, fieldBottom: 120 })).toBe(44);
  });

  it('margin parametresi uygulanır', () => {
    expect(scrollTargetY({ ...base, fieldTop: 640, fieldBottom: 700, margin: 0 })).toBe(300);
  });

  it('sonuç negatif olmaz', () => {
    expect(scrollTargetY({ ...base, fieldTop: 4, fieldBottom: 50 })).toBe(0);
  });

  it('görünür yükseklikten uzun alan üst kenara hizalanır', () => {
    expect(scrollTargetY({ ...base, fieldTop: 300, fieldBottom: 800 })).toBe(284);
  });

  it('sınırda (tam sığan) alan kaydırılmaz', () => {
    expect(scrollTargetY({ ...base, fieldTop: 116, fieldBottom: 484 })).toBe(100);
  });

  it.each([NaN, Infinity])('geçersiz girdi (%p) kaydırma konumunu korur', (bad) => {
    expect(scrollTargetY({ ...base, fieldTop: bad, fieldBottom: 200 })).toBe(100);
  });

  it.each([0, -50])('görünür yükseklik %p ise kaydırma konumunu korur', (viewportHeight) => {
    expect(scrollTargetY({ scrollY: 100, viewportHeight, fieldTop: 600, fieldBottom: 660 })).toBe(100);
  });
});
