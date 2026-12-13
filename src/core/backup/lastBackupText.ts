const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const plural = (n: number, unit: string) => `Son yedek: ${n} ${unit} önce`;

/**
 * Son dışa aktarmanın göreli metni. `lastIso` yok/geçersizse "Henüz yedek alınmadı.".
 * Saat kayması (gelecek tarih) "az önce" sayılır. Yerel saat dilimine bağlı değildir.
 */
export function lastBackupText(lastIso: string | null, nowIso: string): string {
  const last = lastIso === null ? NaN : Date.parse(lastIso);
  const now = Date.parse(nowIso);
  if (!Number.isFinite(last) || !Number.isFinite(now)) return 'Henüz yedek alınmadı.';

  const elapsed = now - last;
  if (elapsed < MINUTE) return 'Son yedek: az önce';
  if (elapsed < HOUR) return plural(Math.floor(elapsed / MINUTE), 'dakika');
  if (elapsed < DAY) return plural(Math.floor(elapsed / HOUR), 'saat');
  const days = Math.floor(elapsed / DAY);
  if (days < 30) return plural(days, 'gün');
  if (days < 365) return plural(Math.floor(days / 30), 'ay');
  return plural(Math.floor(days / 365), 'yıl');
}
