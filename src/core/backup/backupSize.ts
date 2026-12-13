import { MAX_BACKUP_CHARS } from './types';

/** Okumadan önce dosya boyutu sınırı (bayt). Türkçe karakterler 2 bayt olduğundan karakter sınırının 2 katı. */
export const MAX_BACKUP_BYTES = MAX_BACKUP_CHARS * 2;

/**
 * Seçilen dosyanın boyutu (bayt) sınırı aşıyorsa kullanıcıya gösterilecek mesajı döner, yoksa
 * `null`. Boyut bilinmiyorsa (null/undefined/geçersiz) `null`: `parseBackup` karakter sınırı yedek
 * kontrol olarak kalır. Amaç, büyük dosyayı belleğe okumadan reddetmektir.
 */
export function backupSizeError(size: number | null | undefined): string | null {
  if (typeof size !== 'number' || !Number.isFinite(size)) return null;
  return size > MAX_BACKUP_BYTES
    ? 'Yedek dosyası çok büyük; geçerli bir yedek olmayabilir.'
    : null;
}
