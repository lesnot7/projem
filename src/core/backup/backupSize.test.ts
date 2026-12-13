import { MAX_BACKUP_BYTES, backupSizeError } from './backupSize';
import { MAX_BACKUP_CHARS } from './types';

describe('backupSizeError', () => {
  it('sınır karakter sınırının 2 katı (40 MB)', () => {
    expect(MAX_BACKUP_BYTES).toBe(MAX_BACKUP_CHARS * 2);
    expect(MAX_BACKUP_BYTES).toBe(40_000_000);
  });

  it.each([0, 1_000, MAX_BACKUP_BYTES])('%p bayt kabul edilir', (size) => {
    expect(backupSizeError(size)).toBeNull();
  });

  it('sınırı aşan dosyayı reddeder', () => {
    expect(backupSizeError(MAX_BACKUP_BYTES + 1)).toMatch(/çok büyük/);
    expect(backupSizeError(2_000_000_000)).toMatch(/çok büyük/);
  });

  it.each([null, undefined, NaN])('bilinmeyen boyut (%p) engellenmez', (size) => {
    expect(backupSizeError(size)).toBeNull();
  });
});
