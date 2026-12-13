const pad = (n: number, len = 2) => String(n).padStart(len, '0');

function toIso(y: number, m: number, d: number): string {
  return `${pad(y, 4)}-${pad(m)}-${pad(d)}`;
}

/**
 * Cihazın YEREL takvim gününü "YYYY-MM-DD" yazar. `toISOString()` kullanılmaz: UTC+3'te
 * 00:00–02:59 arası bir önceki günü verirdi. Devamsızlık tarihi saat içermeyen takvim günüdür.
 */
export function localDayIso(date: Date): string {
  return toIso(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

/** Takvim gününü `days` kadar kaydırır (saat dilimi/yaz saati etkisiz: UTC aritmetiği). */
export function shiftDayIso(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return toIso(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}

/** "GG.AA.YYYY" (veya `/`, `-` ayraçlı) → "YYYY-MM-DD". Gerçek olmayan gün (31.02) reddedilir. */
export function parseDayInput(text: string): { ok: true; value: string } | { ok: false } {
  const m = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec(text.trim());
  if (!m) return { ok: false };
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = new Date(Date.UTC(y, mo - 1, d));
  const real = t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d;
  return real && y >= 2000 && y <= 2100 ? { ok: true, value: toIso(y, mo, d) } : { ok: false };
}

/** "YYYY-MM-DD" (veya ISO zaman damgasının gün kısmı) → "GG.AA.YYYY". Tanınmazsa olduğu gibi. */
export function formatDay(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : iso;
}
