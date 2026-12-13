import type { SqlExecutor } from '../migrations/types';
import type { BackupTable } from './tables';

/**
 * `restore` modu: yedekte karşılığı olmayan canlı yerel satırları soft-delete eder
 * (fiziksel DELETE yok). `kept`, yedekte bulunan/eşleşen yerel id'lerdir. Gizlenen sayısını
 * döner. `NOT IN (...)` kullanılmaz; büyük yedeklerde SQLite değişken sınırına takılmasın diye
 * kimlikler okunup tek tek güncellenir.
 */
export async function hideRowsMissingFromBackup(
  tx: SqlExecutor,
  def: BackupTable,
  kept: ReadonlySet<string>,
  now: string,
): Promise<number> {
  const live = await tx.getAllAsync<{ id: string }>(
    `SELECT id FROM ${def.table} WHERE deletedAt IS NULL`,
    [],
  );
  let hidden = 0;
  for (const { id } of live) {
    if (kept.has(id)) continue;
    await tx.runAsync(`UPDATE ${def.table} SET deletedAt = ?, updatedAt = ? WHERE id = ?`, [now, now, id]);
    hidden++;
  }
  return hidden;
}
