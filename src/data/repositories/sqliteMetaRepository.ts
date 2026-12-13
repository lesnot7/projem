import type { SqlExecutor } from '../migrations/types';
import type { MetaRepository } from './types';

/**
 * Cihaza özgü anahtar/değer deposu (`meta` tablosu): yedeğe girmez, birleştirme/restore'dan
 * etkilenmez. Fiziksel DELETE yoktur; "temizlemek" = boş metin yazmak (`get` boşu `null` sayar).
 */
export class SqliteMetaRepository implements MetaRepository {
  constructor(private readonly db: SqlExecutor) {}

  async get(key: string): Promise<string | null> {
    const row = await this.db.getFirstAsync<{ value: string }>('SELECT value FROM meta WHERE key = ?', [key]);
    return row && row.value !== '' ? row.value : null;
  }

  async set(key: string, value: string): Promise<void> {
    await this.db.runAsync('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)', [key, value]);
  }

  clear(key: string): Promise<void> {
    return this.set(key, '');
  }
}
