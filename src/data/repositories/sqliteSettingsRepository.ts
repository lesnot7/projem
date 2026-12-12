import type { SqlExecutor } from '../migrations/types';
import type { RepositoryDeps, SettingsRepository } from './types';

export class SqliteSettingsRepository implements SettingsRepository {
  constructor(
    private readonly db: SqlExecutor,
    private readonly deps: RepositoryDeps,
  ) {}

  async get(key: string): Promise<string | null> {
    const row = await this.db.getFirstAsync<{ value: string }>(
      'SELECT value FROM settings WHERE key = ? AND deletedAt IS NULL',
      [key],
    );
    return row ? row.value : null;
  }

  /**
   * Tek atomik upsert: yoksa ekler; varsa değeri ve updatedAt'i yazar,
   * deletedAt'i temizler (silinmiş satırı canlandırır). id ve createdAt korunur.
   */
  async set(key: string, value: string): Promise<void> {
    const now = this.deps.now();
    await this.db.runAsync(
      `INSERT INTO settings (id, createdAt, updatedAt, deletedAt, key, value)
       VALUES (?, ?, ?, NULL, ?, ?)
       ON CONFLICT(key) DO UPDATE SET
         value = excluded.value,
         updatedAt = excluded.updatedAt,
         deletedAt = NULL`,
      [this.deps.newId(), now, now, key, value],
    );
  }

  async softDelete(key: string): Promise<void> {
    const now = this.deps.now();
    await this.db.runAsync(
      'UPDATE settings SET deletedAt = ?, updatedAt = ? WHERE key = ? AND deletedAt IS NULL',
      [now, now, key],
    );
  }
}
