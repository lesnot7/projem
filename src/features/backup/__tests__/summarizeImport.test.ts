import { importHint, summarizeImport } from '../summarizeImport';

const c = (added: number, updated: number, unchanged: number, keptLocal = 0, hidden = 0) => ({
  added, updated, unchanged, keptLocal, hidden,
});
const all = (x: ReturnType<typeof c>, y = x) => ({
  courses: x, gradeComponents: y, absences: y, focusSessions: y, settings: y,
});

describe('summarizeImport', () => {
  it('tüm tabloların sayılarını toplar; keptLocal yoksa o parça yazılmaz', () => {
    const result = {
      courses: c(2, 1, 0), gradeComponents: c(5, 0, 3), absences: c(4, 2, 10),
      focusSessions: c(1, 0, 20), settings: c(0, 0, 7),
    };
    expect(summarizeImport(result)).toBe('12 eklendi, 3 güncellendi, 40 zaten aynı.');
  });

  it('keptLocal varsa ayrı parça olarak yazar', () => {
    const result = all(c(0, 0, 1), c(0, 0, 0, 2));
    expect(summarizeImport(result)).toBe(
      '0 eklendi, 0 güncellendi, 1 zaten aynı, 8 yerelde daha yeni olduğu için korundu.',
    );
  });

  it('hidden varsa son parça olarak yazar', () => {
    const result = all(c(0, 1, 2), c(0, 0, 0, 0, 1));
    expect(summarizeImport(result)).toBe(
      '0 eklendi, 1 güncellendi, 2 zaten aynı, 4 yedekte olmadığı için gizlendi.',
    );
  });

  it('boş sonuçta sıfırları yazar', () => {
    expect(summarizeImport(all(c(0, 0, 0)))).toBe('0 eklendi, 0 güncellendi, 0 zaten aynı.');
  });
});

describe('importHint', () => {
  it('keptLocal sıfırsa null döner', () => {
    expect(importHint(all(c(1, 1, 5)))).toBeNull();
  });

  it('keptLocal toplamını olgusal metinde belirtir', () => {
    const hint = importHint(all(c(0, 0, 0), c(0, 0, 0, 1)));
    expect(hint).toMatch(/Yerelde daha yeni olan 4 kayıt yedekle ezilmedi/);
  });
});
