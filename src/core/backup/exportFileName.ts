/**
 * Paylaşılan yedeğin dosya adı: `ogrenci-yedek-YYYY-AA-GG_SS-dd-ss.json` (yerel tarih/saat).
 * Zaman damgası UTC saklanır; yalnızca ad için `utcOffsetMinutes` kadar kaydırılır (ör. +180).
 * Geçersiz tarihte `ogrenci-yedek.json` döner.
 */
export function exportFileName(exportedAt: string, utcOffsetMinutes: number): string {
  const ms = Date.parse(exportedAt);
  if (!Number.isFinite(ms) || !Number.isFinite(utcOffsetMinutes)) return 'ogrenci-yedek.json';
  const local = new Date(ms + utcOffsetMinutes * 60_000).toISOString().slice(0, 19);
  return `ogrenci-yedek-${local.replace('T', '_').replace(/:/g, '-')}.json`;
}
