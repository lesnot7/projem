import type { SqlExecutor } from '../migrations/types';

const KEY = 'lastExportedAt';

/**
 * Son dışa aktarma zamanı (UTC ISO-8601), `meta` tablosunda. Cihaza özgü bilgidir:
 * yedeğe girmez, birleştirme/restore'dan etkilenmez.
 */
export async function readLastExportedAt(db: SqlExecutor): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM meta WHERE key = ?', [KEY]);
  return row?.value ?? null;
}

export async function writeLastExportedAt(db: SqlExecutor, iso: string): Promise<void> {
  await db.runAsync('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)', [KEY, iso]);
}
