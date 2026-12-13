import { autoBackupLabel, autoBackupTime, formatBytes, isAutoBackupName } from './autoBackupInfo';

const NAME = 'otomatik-yedek-2026-06-01T09-30-15-123Z.json';

describe('isAutoBackupName / autoBackupTime', () => {
  it('geçerli adı tanır ve UTC zamanı çıkarır', () => {
    expect(isAutoBackupName(NAME)).toBe(true);
    expect(autoBackupTime(NAME)).toBe('2026-06-01T09:30:15.123Z');
  });

  it('yol ayracı, başka ad ve gerçek olmayan tarihi reddeder', () => {
    for (const bad of [
      '../otomatik-yedek-2026-06-01T09-30-15-123Z.json',
      'otomatik-yedek-2026-06-01T09-30-15-123Z.json/../x',
      'sub/otomatik-yedek-2026-06-01T09-30-15-123Z.json',
      'ogrenci-yedek-2026-06-01_09-30-15.json',
      'otomatik-yedek-.json',
      '',
    ]) {
      expect(isAutoBackupName(bad)).toBe(false);
      expect(autoBackupTime(bad)).toBeNull();
    }
    expect(isAutoBackupName('otomatik-yedek-2026-13-45T99-99-99-999Z.json')).toBe(true); // biçim
    expect(autoBackupTime('otomatik-yedek-2026-13-45T99-99-99-999Z.json')).toBeNull(); // ama tarih değil
  });
});

describe('autoBackupLabel', () => {
  it('yerel saate çevirir (UTC+3) ve gün sınırını geçer', () => {
    expect(autoBackupLabel(NAME, 180)).toBe('01.06.2026 12:30');
    expect(autoBackupLabel('otomatik-yedek-2026-06-01T22-05-00-000Z.json', 180)).toBe('02.06.2026 01:05');
    expect(autoBackupLabel(NAME, 0)).toBe('01.06.2026 09:30');
  });
  it('tanınmayan adı olduğu gibi döner', () => {
    expect(autoBackupLabel('bozuk.json', 180)).toBe('bozuk.json');
  });
});

describe('formatBytes', () => {
  it('birim seçer ve ondalık virgül kullanır', () => {
    expect(formatBytes(512)).toBe('512 bayt');
    expect(formatBytes(12_700)).toBe('12,4 KB');
    expect(formatBytes(1024)).toBe('1 KB');
    expect(formatBytes(3.2 * 1024 * 1024)).toBe('3,2 MB');
    expect(formatBytes(-1)).toBe('');
    expect(formatBytes(NaN)).toBe('');
  });
});
