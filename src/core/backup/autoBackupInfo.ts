import { formatNumber } from '../numbers/formatNumber';

/** `data/backup/fileStore.autoBackupFileName` çıktısı: otomatik-yedek-<UTC, : ve . yerine ->.json */
const AUTO_NAME = /^otomatik-yedek-(\d{4})-(\d{2})-(\d{2})T(\d{2})-(\d{2})-(\d{2})-(\d{3})Z\.json$/;

/** Geçerli bir otomatik yedek dosya adı mı? Yol ayracı içeren veya başka adlar reddedilir. */
export function isAutoBackupName(name: string): boolean {
  return AUTO_NAME.test(name);
}

/** Dosya adındaki UTC zamanı (ISO-8601); geçersiz ad veya gerçek olmayan tarihte `null`. */
export function autoBackupTime(name: string): string | null {
  const m = AUTO_NAME.exec(name);
  if (!m) return null;
  const iso = `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}.${m[7]}Z`;
  return Number.isNaN(Date.parse(iso)) ? null : iso;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "GG.AA.YYYY SS:dd" (yerel saat; `utcOffsetMinutes` kadar kaydırılır). Tanınmayan adda dosya adı. */
export function autoBackupLabel(name: string, utcOffsetMinutes: number): string {
  const iso = autoBackupTime(name);
  if (iso === null || !Number.isFinite(utcOffsetMinutes)) return name;
  const d = new Date(Date.parse(iso) + utcOffsetMinutes * 60_000);
  return `${pad(d.getUTCDate())}.${pad(d.getUTCMonth() + 1)}.${d.getUTCFullYear()} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

/** Bayt sayısını okunur yazar: 512 → "512 bayt", 12.700 → "12,4 KB", 3.2 MB → "3,1 MB". */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '';
  if (bytes < 1024) return `${bytes} bayt`;
  if (bytes < 1024 * 1024) return `${formatNumber(bytes / 1024, 1)} KB`;
  return `${formatNumber(bytes / (1024 * 1024), 1)} MB`;
}
