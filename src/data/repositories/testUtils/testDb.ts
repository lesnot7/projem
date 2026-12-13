import Database from 'better-sqlite3';

import { migrations, runMigrations } from '../../migrations';
import type { BindValue, SqlExecutor } from '../../migrations/types';
import type { RepositoryDeps } from '../types';

/** better-sqlite3'ü SqlExecutor arayüzüne uyarlar (yalnızca testlerde). */
class BetterSqliteExecutor implements SqlExecutor {
  constructor(private readonly db: Database.Database) {}

  async execAsync(sql: string): Promise<void> {
    this.db.exec(sql);
  }

  async runAsync(sql: string, params: BindValue[]): Promise<unknown> {
    return this.db.prepare(sql).run(...params);
  }

  async getFirstAsync<T>(sql: string, params: BindValue[]): Promise<T | null> {
    return (this.db.prepare(sql).get(...params) as T | undefined) ?? null;
  }

  async getAllAsync<T>(sql: string, params: BindValue[]): Promise<T[]> {
    return this.db.prepare(sql).all(...params) as T[];
  }
}

/** Gerçek migration'larla hazırlanmış, bellek içi yeni bir veritabanı (`upTo`: yalnızca ilk N migration, yükseltme testleri için). */
export async function createTestDb(upTo: number = migrations.length): Promise<SqlExecutor> {
  const raw = new Database(':memory:');
  raw.pragma('foreign_keys = ON');
  const db = new BetterSqliteExecutor(raw);
  await runMigrations(db, migrations.slice(0, upTo));
  return db;
}

/** Deterministik id (id-1, id-2, ...) ve ilerleyen saat (dakika bazlı). */
export function createTestDeps(): RepositoryDeps & { tick: () => void } {
  let n = 0;
  let minute = 0;
  const iso = () => new Date(Date.UTC(2026, 0, 1, 0, minute)).toISOString();
  return {
    newId: () => `id-${++n}`,
    now: iso,
    tick: () => {
      minute += 1;
    },
  };
}
