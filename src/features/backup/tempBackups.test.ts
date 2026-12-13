import { staleBackupNames } from './tempBackups';

describe('staleBackupNames', () => {
  it('yedek kopyalarını döner, geçerli dosyayı korur', () => {
    const names = ['ogrenci-yedek-2026-06-01_10-00-00.json', 'ogrenci-yedek-2026-06-02_10-00-00.json', 'ogrenci-yedek.json'];
    expect(staleBackupNames(names, 'ogrenci-yedek-2026-06-02_10-00-00.json')).toEqual([
      'ogrenci-yedek-2026-06-01_10-00-00.json',
      'ogrenci-yedek.json',
    ]);
  });

  it('başka dosyalara dokunmaz', () => {
    const names = ['foto.jpg', 'yedek.json', 'ogrenci-yedek-2026.txt', 'otomatik-yedek-1.json'];
    expect(staleBackupNames(names, 'x.json')).toEqual([]);
  });

  it('boş listede boş döner', () => {
    expect(staleBackupNames([], 'x.json')).toEqual([]);
  });
});
