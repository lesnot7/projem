import type { ImportResult } from '@/data/backup';

function totals(result: ImportResult) {
  const total = { added: 0, updated: 0, unchanged: 0, keptLocal: 0, hidden: 0 };
  for (const counts of Object.values(result)) {
    total.added += counts.added;
    total.updated += counts.updated;
    total.unchanged += counts.unchanged;
    total.keptLocal += counts.keptLocal;
    total.hidden += counts.hidden;
  }
  return total;
}

/**
 * "12 eklendi, 3 güncellendi, 30 zaten aynı, 10 yerelde daha yeni olduğu için korundu."
 * Tüm tabloların toplamı; `keptLocal` ve `hidden` sıfırsa o parçalar yazılmaz.
 */
export function summarizeImport(result: ImportResult): string {
  const t = totals(result);
  const parts = [`${t.added} eklendi`, `${t.updated} güncellendi`, `${t.unchanged} zaten aynı`];
  if (t.keptLocal > 0) parts.push(`${t.keptLocal} yerelde daha yeni olduğu için korundu`);
  if (t.hidden > 0) parts.push(`${t.hidden} yedekte olmadığı için gizlendi`);
  return `${parts.join(', ')}.`;
}

/** Yerel kayıtlar yedeği geçtiyse olgusal ipucu; yoksa `null`. */
export function importHint(result: ImportResult): string | null {
  const { keptLocal } = totals(result);
  if (keptLocal === 0) return null;
  return `Yerelde daha yeni olan ${keptLocal} kayıt yedekle ezilmedi (örneğin sildiğin bir kaydın geri gelmemesi bu yüzdendir).`;
}
