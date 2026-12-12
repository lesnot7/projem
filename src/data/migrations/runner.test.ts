import { FakeExecutor } from './fakeExecutor';
import { migrations as realMigrations, LATEST_SCHEMA_VERSION } from './index';
import { runMigrations } from './runner';
import type { Migration } from './types';

const make = (version: number, sql = `-- m${version}`): Migration => ({
  version,
  up: async (db) => db.execAsync(sql),
});

describe('runMigrations', () => {
  it('boş DB’de tüm migration’ları uygular', async () => {
    const db = new FakeExecutor();
    const version = await runMigrations(db, [make(1), make(2)]);
    expect(version).toBe(2);
    expect(db.meta.get('schemaVersion')).toBe('2');
  });

  it('tekrar çalıştırıldığında idempotent’tir', async () => {
    const db = new FakeExecutor();
    await runMigrations(db, [make(1), make(2)]);
    db.log = [];
    await runMigrations(db, [make(1), make(2)]);
    expect(db.log.some((l) => l.startsWith('-- m'))).toBe(false);
  });

  it('yalnızca bekleyen migration’ları çalıştırır', async () => {
    const db = new FakeExecutor();
    await runMigrations(db, [make(1)]);
    db.log = [];
    await runMigrations(db, [make(1), make(2)]);
    expect(db.log).toContain('-- m2');
    expect(db.log).not.toContain('-- m1');
  });

  it('hatada rollback yapar ve sürümü artırmaz', async () => {
    const db = new FakeExecutor();
    await runMigrations(db, [make(1)]);
    db.failOn = 'BOOM';
    await expect(runMigrations(db, [make(1), make(2, 'BOOM')])).rejects.toThrow('fail: BOOM');
    expect(db.log[db.log.length - 1]).toBe('ROLLBACK');
    expect(db.meta.get('schemaVersion')).toBe('1');
  });

  it('gelecekteki DB sürümünü reddeder', async () => {
    const db = new FakeExecutor();
    db.meta.set('schemaVersion', '5');
    await expect(runMigrations(db, [make(1)])).rejects.toThrow('yeni');
  });

  it('ardışık olmayan sürümleri reddeder', async () => {
    await expect(runMigrations(new FakeExecutor(), [make(1), make(3)])).rejects.toThrow('ardışık');
  });
});

describe('gerçek migration listesi', () => {
  it('ardışıktır ve LATEST_SCHEMA_VERSION ile uyumludur', () => {
    expect(LATEST_SCHEMA_VERSION).toBe(realMigrations.length);
  });

  it('0001 tüm tablolarda zorunlu alanları içerir', async () => {
    const db = new FakeExecutor();
    await runMigrations(db, realMigrations);
    const sql = db.log.find((l) => l.includes('CREATE TABLE courses')) ?? '';
    for (const t of ['courses', 'grade_components', 'absences', 'focus_sessions', 'settings']) {
      expect(sql).toContain(`CREATE TABLE ${t}`);
    }
    expect(sql.match(/updatedAt TEXT NOT NULL/g)).toHaveLength(5);
    expect(sql.match(/deletedAt TEXT/g)).toHaveLength(5);
    expect(sql).not.toMatch(/DELETE FROM/);
  });
});
