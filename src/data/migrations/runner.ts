import type { Migration, SqlExecutor } from './types';

const SCHEMA_KEY = 'schemaVersion';

async function readVersion(db: SqlExecutor): Promise<number> {
  await db.execAsync(
    `CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);`,
  );
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM meta WHERE key = ?',
    [SCHEMA_KEY],
  );
  return row ? Number(row.value) : 0;
}

function assertSequential(migrations: Migration[]): void {
  migrations.forEach((m, i) => {
    if (m.version !== i + 1) {
      throw new Error(`Migration sürümleri ardışık olmalı: beklenen ${i + 1}, bulunan ${m.version}`);
    }
  });
}

/**
 * Bekleyen migration'ları sırayla uygular. Her migration ve sürüm güncellemesi
 * tek transaction'dadır; hata olursa geri alınır ve sürüm artmaz.
 * @returns Çalıştırma sonrası şema sürümü.
 */
export async function runMigrations(
  db: SqlExecutor,
  migrations: Migration[],
): Promise<number> {
  assertSequential(migrations);
  const latest = migrations.length;
  let current = await readVersion(db);

  if (current > latest) {
    throw new Error(
      `Veritabanı sürümü (${current}) uygulamanın desteklediği sürümden (${latest}) yeni.`,
    );
  }

  for (const migration of migrations.slice(current)) {
    await db.execAsync('BEGIN');
    try {
      await migration.up(db);
      await db.runAsync('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)', [
        SCHEMA_KEY,
        String(migration.version),
      ]);
      await db.execAsync('COMMIT');
      current = migration.version;
    } catch (error) {
      await db.execAsync('ROLLBACK');
      throw error;
    }
  }
  return current;
}
