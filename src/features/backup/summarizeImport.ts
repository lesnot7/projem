import type { ImportResult } from '@/data/backup';

/** "12 eklendi, 3 güncellendi, 40 değişmedi." — tüm tabloların toplamı. */
export function summarizeImport(result: ImportResult): string {
  const total = { added: 0, updated: 0, skipped: 0 };
  for (const counts of Object.values(result)) {
    total.added += counts.added;
    total.updated += counts.updated;
    total.skipped += counts.skipped;
  }
  return `${total.added} eklendi, ${total.updated} güncellendi, ${total.skipped} değişmedi.`;
}
