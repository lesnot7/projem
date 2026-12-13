import { createTestDb } from '../repositories/testUtils/testDb';
import { LATEST_SCHEMA_VERSION, migrations, runMigrations } from './index';

const T = '2026-01-01T00:00:00.000Z';
const insertCourse = (db: Awaited<ReturnType<typeof createTestDb>>) =>
  db.runAsync(
    "INSERT INTO courses (id, createdAt, updatedAt, deletedAt, name) VALUES ('c1', ?, ?, NULL, 'Ders')",
    [T, T],
  );
const insertComponent = (db: Awaited<ReturnType<typeof createTestDb>>, id: string, name: string, deletedAt: string | null = null) =>
  db.runAsync(
    'INSERT INTO grade_components (id, createdAt, updatedAt, deletedAt, courseId, name, weight, score) VALUES (?, ?, ?, ?, ?, ?, 50, NULL)',
    [id, T, T, deletedAt, 'c1', name],
  );

describe('migration 0002: grade_components.kind', () => {
  it('v1 veritabanını yükseltir: adı Final olanlar final, diğerleri regular; updatedAt değişmez', async () => {
    const db = await createTestDb(1);
    await insertCourse(db);
    await insertComponent(db, 'a', 'Vize');
    await insertComponent(db, 'b', 'Final');
    await insertComponent(db, 'c', 'FINAL', T); // silinmiş satır da dönüştürülür
    await insertComponent(db, 'd', 'Final Sınavı');
    await insertComponent(db, 'e', 'FİNAL');

    expect(await runMigrations(db, migrations)).toBe(LATEST_SCHEMA_VERSION);
    const rows = await db.getAllAsync<{ id: string; kind: string; updatedAt: string }>(
      'SELECT id, kind, updatedAt FROM grade_components ORDER BY id',
      [],
    );
    expect(rows.map((r) => [r.id, r.kind])).toEqual([
      ['a', 'regular'], ['b', 'final'], ['c', 'final'], ['d', 'regular'], ['e', 'final'],
    ]);
    expect(rows.every((r) => r.updatedAt === T)).toBe(true);
  });

  it('temiz kurulumda varsayılan regular; geçersiz değeri CHECK reddeder', async () => {
    const db = await createTestDb();
    await insertCourse(db);
    await insertComponent(db, 'a', 'Vize');
    expect((await db.getFirstAsync<{ kind: string }>('SELECT kind FROM grade_components', []))?.kind).toBe('regular');
    await expect(db.runAsync("UPDATE grade_components SET kind = 'bonus'", [])).rejects.toThrow();
  });

  it('ikinci kez çalıştırmak hiçbir şeyi değiştirmez', async () => {
    const db = await createTestDb(1);
    await insertCourse(db);
    await insertComponent(db, 'b', 'Final');
    await runMigrations(db, migrations);
    expect(await runMigrations(db, migrations)).toBe(LATEST_SCHEMA_VERSION);
    expect((await db.getFirstAsync<{ kind: string }>('SELECT kind FROM grade_components', []))?.kind).toBe('final');
  });
});
