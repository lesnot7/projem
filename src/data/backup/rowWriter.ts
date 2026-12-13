import type { BindValue, SqlExecutor } from '../migrations/types';
import type { BackupTable } from './tables';

export interface TableCounts {
  added: number;
  updated: number;
  /** Yerelde zaten aynı (updatedAt eşit). */
  unchanged: number;
  /** Yerel kayıt yedekten daha yeni olduğu için yedek yok sayıldı. */
  keptLocal: number;
  /** Yalnızca `restore` modu: yedekte olmadığı için gizlenen (soft-delete) yerel kayıt. */
  hidden: number;
}

/** `merge`: updatedAt daha yeni olan kazanır. `restore`: yedekteki satırlar her zaman kazanır. */
export type ImportMode = 'merge' | 'restore';

interface Existing {
  id: string;
  updatedAt: string;
}

const sameValue = (a: unknown, b: unknown) => (a ?? null) === (b ?? null);

const CHILD_TABLES = ['grade_components', 'absences', 'focus_sessions'] as const;

/**
 * Satırları orijinal id, createdAt, updatedAt ve deletedAt değerleriyle yazar
 * (repository `create`/`update` yolunu kullanmaz; o yol id ve zaman damgası üretir).
 *
 * Birleştirme: aynı id yerelde yoksa eklenir; varsa yalnızca yedekteki `updatedAt` daha
 * yeniyse üzerine yazılır. Eşitlikte yerel kalır (`unchanged`); yerel daha yeniyse de kalır
 * (`keptLocal`). settings için aynı `key` farklı id ile
 * yerelde varsa o satır eşleşir ve yerel id korunur. Fiziksel DELETE yoktur.
 * `restore` modunda yedekteki satır `updatedAt`'e bakmadan kazanır (sütunların tümü zaten
 * aynıysa `unchanged`); eşleşen/eklenen yerel id'ler `touched` kümesine yazılır.
 * Tablo/sütun adları `BACKUP_TABLES` beyaz listesinden gelir, değerler parametreli bağlanır.
 */
export async function mergeRows(
  tx: SqlExecutor,
  def: BackupTable,
  rows: readonly object[],
  { mode = 'merge', touched }: { mode?: ImportMode; touched?: Set<string> } = {},
): Promise<TableCounts> {
  const counts: TableCounts = { added: 0, updated: 0, unchanged: 0, keptLocal: 0, hidden: 0 };
  const { table, columns, naturalKey } = def;
  const updatable = columns.filter((c) => c !== 'id');

  for (const raw of rows) {
    const row = raw as Record<string, BindValue>;
    let existing = await tx.getFirstAsync<Existing>(
      `SELECT id, updatedAt FROM ${table} WHERE id = ?`,
      [row.id],
    );
    if (!existing && naturalKey) {
      existing = await tx.getFirstAsync<Existing>(
        `SELECT id, updatedAt FROM ${table} WHERE ${naturalKey} = ?`,
        [row[naturalKey]],
      );
    }

    if (!existing) {
      touched?.add(String(row.id));
      await tx.runAsync(
        `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`,
        columns.map((c) => row[c]),
      );
      counts.added++;
    } else if (mode === 'restore') {
      touched?.add(existing.id);
      const local = await tx.getFirstAsync<Record<string, unknown>>(
        `SELECT ${updatable.join(', ')} FROM ${table} WHERE id = ?`,
        [existing.id],
      );
      if (local && updatable.every((c) => sameValue(local[c], row[c]))) {
        counts.unchanged++;
      } else {
        await tx.runAsync(
          `UPDATE ${table} SET ${updatable.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`,
          [...updatable.map((c) => row[c]), existing.id],
        );
        counts.updated++;
      }
    } else if (String(row.updatedAt) > existing.updatedAt) {
      touched?.add(existing.id);
      await tx.runAsync(
        `UPDATE ${table} SET ${updatable.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`,
        [...updatable.map((c) => row[c]), existing.id],
      );
      counts.updated++;
    } else if (String(row.updatedAt) === existing.updatedAt) {
      touched?.add(existing.id);
      counts.unchanged++;
    } else {
      touched?.add(existing.id);
      counts.keptLocal++;
    }
  }
  return counts;
}

/**
 * Silinmiş dersin altında canlı kalmış kayıtları gizler (ders silme kaskadıyla aynı
 * değişmez kural). Birleştirme sonrası, örn. yedekte olup yerelde silinmiş derse eklenen
 * yeni kayıtlar için gerekir.
 */
export async function hideChildrenOfDeletedCourses(tx: SqlExecutor, now: string): Promise<void> {
  for (const table of CHILD_TABLES) {
    await tx.runAsync(
      `UPDATE ${table} SET deletedAt = ?, updatedAt = ?
       WHERE deletedAt IS NULL AND courseId IN (SELECT id FROM courses WHERE deletedAt IS NOT NULL)`,
      [now, now],
    );
  }
}
