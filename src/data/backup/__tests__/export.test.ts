import { parseBackup } from '@/core/backup';
import { ROW_SPECS } from '@/core/backup/rowSpecs';
import { LATEST_SCHEMA_VERSION } from '../../migrations';
import { exportBackup } from '../exportBackup';
import { BACKUP_TABLES } from '../tables';
import { NOW, importDeps, seededDb } from '../testUtils/backupTestKit';
import { createTestDb } from '../../repositories/testUtils/testDb';

const deps = importDeps();

describe('exportBackup', () => {
  it('üst bilgiyi doldurur; tüm tabloları silinmişler dahil, tam satırlarla verir', async () => {
    const { db } = await seededDb();
    const file = await exportBackup(db, deps);

    expect(file).toMatchObject({ schemaVersion: LATEST_SCHEMA_VERSION, exportedAt: NOW, appVersion: '1.0.0' });
    expect(file.data.courses.map((c) => c.name)).toEqual(['Matematik', 'Fizik']);
    const fizik = file.data.courses[1];
    expect(fizik.deletedAt).not.toBeNull();
    expect(file.data.gradeComponents).toHaveLength(2);
    expect(file.data.gradeComponents.every((g) => g.courseId.length > 0 && g.id.length > 0)).toBe(true);
    expect(file.data.focusSessions.map((f) => f.courseId)).toContain(null);
    const settings = file.data.settings.map((s) => [s.key, s.deletedAt !== null]);
    expect(settings).toHaveLength(2);
    expect(settings).toEqual(expect.arrayContaining([['pomodoro.workMin', false], ['old.key', true]]));
  });

  it('satırlar veritabanındakiyle birebir aynıdır', async () => {
    const { db } = await seededDb();
    const file = await exportBackup(db, deps);
    for (const { key, table } of BACKUP_TABLES) {
      const raw = await db.getAllAsync(`SELECT * FROM ${table} ORDER BY createdAt, id`, []);
      expect(file.data[key]).toEqual(raw);
    }
  });

  it('boş veritabanında boş tablolar verir', async () => {
    const file = await exportBackup(await createTestDb(), deps);
    expect(file.data).toEqual({ courses: [], gradeComponents: [], absences: [], focusSessions: [], settings: [] });
  });

  it('çıktı core doğrulamasından geçer ve aynen geri okunur', async () => {
    const { db } = await seededDb();
    const file = await exportBackup(db, deps);
    const parsed = parseBackup(JSON.stringify(file), { supportedVersion: LATEST_SCHEMA_VERSION });
    expect(parsed).toEqual({ ok: true, backup: file });
  });
});

describe('yedek eşlemesi şemayla uyumlu (şema değişikliğinde unutulan tabloyu yakalar)', () => {
  it('veritabanındaki her tablo (meta hariç) yedek tablolarında vardır', async () => {
    const db = await createTestDb();
    const rows = await db.getAllAsync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name <> 'meta'",
      [],
    );
    expect(rows.map((r) => r.name).sort()).toEqual(BACKUP_TABLES.map((t) => t.table).sort());
  });

  it.each(BACKUP_TABLES.map((t) => [t.table, t] as const))('%s: sütunlar şemayla birebir', async (_n, def) => {
    const db = await createTestDb();
    const info = await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${def.table})`, []);
    expect(info.map((c) => c.name).sort()).toEqual([...def.columns].sort());
  });

  it.each(BACKUP_TABLES.map((t) => [t.key, t] as const))('%s: core doğrulayıcı alanlarıyla birebir', (_n, def) => {
    expect(Object.keys(ROW_SPECS[def.key]).sort()).toEqual([...def.columns].sort());
  });
});
