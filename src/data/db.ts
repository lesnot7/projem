import * as SQLite from 'expo-sqlite';

import { migrations, runMigrations } from './migrations';

const DB_NAME = 'app.db';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

/** Tek bir bağlantı açar, pragma'ları ayarlar ve migration'ları çalıştırır. */
async function open(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync(DB_NAME);
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  await runMigrations(db, migrations);
  return db;
}

/** Repository'ler bağlantıyı buradan alır. İlk çağrıda DB hazırlanır. */
export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = open().catch((error) => {
      dbPromise = null; // başarısız açılış sonraki denemeyi engellemesin
      throw error;
    });
  }
  return dbPromise;
}

export async function initDatabase(): Promise<void> {
  await getDb();
}
