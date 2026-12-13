import { summarizeImport } from '../summarizeImport';

const c = (added: number, updated: number, skipped: number) => ({ added, updated, skipped });

describe('summarizeImport', () => {
  it('tüm tabloların sayılarını toplar', () => {
    const result = {
      courses: c(2, 1, 0), gradeComponents: c(5, 0, 3), absences: c(4, 2, 10),
      focusSessions: c(1, 0, 20), settings: c(0, 0, 7),
    };
    expect(summarizeImport(result)).toBe('12 eklendi, 3 güncellendi, 40 değişmedi.');
  });

  it('boş sonuçta sıfırları yazar', () => {
    const none = c(0, 0, 0);
    const result = { courses: none, gradeComponents: none, absences: none, focusSessions: none, settings: none };
    expect(summarizeImport(result)).toBe('0 eklendi, 0 güncellendi, 0 değişmedi.');
  });
});
