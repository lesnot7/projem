import { createTestDb } from '../repositories/testUtils/testDb';
import { LATEST_SCHEMA_VERSION, migrations, runMigrations } from './index';

const T = '2026-01-01T00:00:00.000Z';
const insert = (db: Awaited<ReturnType<typeof createTestDb>>, extra = '', values: unknown[] = []) =>
  db.runAsync(
    `INSERT INTO courses (id, createdAt, updatedAt, deletedAt, name${extra ? ', ' + extra : ''}) VALUES ('c1', ?, ?, NULL, 'Ders'${values.map(() => ', ?').join('')})`,
    [T, T, ...(values as never[])],
  );

describe('migration 0003: semesterWeeks + practiceAbsenceLimitPercent', () => {
  it('v2 veritabanını yükseltir: mevcut dersler 14 hafta ve null uygulama limiti alır; updatedAt değişmez', async () => {
    const db = await createTestDb(2);
    await insert(db);
    expect(await runMigrations(db, migrations)).toBe(LATEST_SCHEMA_VERSION);
    const row = await db.getFirstAsync<Record<string, unknown>>('SELECT * FROM courses', []);
    expect(row).toMatchObject({ semesterWeeks: 14, practiceAbsenceLimitPercent: null, updatedAt: T });
  });

  it('CHECK: hafta 1–52, uygulama yüzdesi 0–100 veya NULL', async () => {
    const db = await createTestDb();
    await expect(insert(db, 'semesterWeeks', [0])).rejects.toThrow();
    await expect(insert(db, 'semesterWeeks', [53])).rejects.toThrow();
    await expect(insert(db, 'practiceAbsenceLimitPercent', [101])).rejects.toThrow();
    await insert(db, 'semesterWeeks, practiceAbsenceLimitPercent', [7, 20]);
  });
});
