import { exportFileName } from './exportFileName';

const AT = '2026-06-01T11:30:05.123Z';

describe('exportFileName', () => {
  it.each([
    [0, 'ogrenci-yedek-2026-06-01_11-30-05.json'],
    [180, 'ogrenci-yedek-2026-06-01_14-30-05.json'],
    [-300, 'ogrenci-yedek-2026-06-01_06-30-05.json'],
    [330, 'ogrenci-yedek-2026-06-01_17-00-05.json'],
  ])('ofset %p dk → %s', (offset, expected) => {
    expect(exportFileName(AT, offset)).toBe(expected);
  });

  it('yerel gün UTC gününden farklıysa yerel günü kullanır', () => {
    expect(exportFileName('2026-06-01T22:15:00.000Z', 180)).toBe('ogrenci-yedek-2026-06-02_01-15-00.json');
    expect(exportFileName('2026-06-01T02:15:00.000Z', -300)).toBe('ogrenci-yedek-2026-05-31_21-15-00.json');
  });

  it('yıl sonu geçişini doğru yapar', () => {
    expect(exportFileName('2026-12-31T22:00:00.000Z', 180)).toBe('ogrenci-yedek-2027-01-01_01-00-00.json');
  });

  it('aynı dakikadaki iki dışa aktarma farklı ad alır (saniye)', () => {
    expect(exportFileName('2026-06-01T11:30:05.000Z', 0)).not.toBe(exportFileName('2026-06-01T11:30:06.000Z', 0));
  });

  it.each([['geçersiz', 0], [AT, NaN]])('geçersiz girdi (%p, %p) → yedek adı', (at, offset) => {
    expect(exportFileName(at as string, offset as number)).toBe('ogrenci-yedek.json');
  });
});
