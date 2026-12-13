import type { SqlExecutor } from '../../migrations/types';
import { SqliteCourseRepository } from '../sqliteCourseRepository';
import { createTestDb, createTestDeps } from '../testUtils/testDb';

const course = {
  name: 'Matematik',
  term: null,
  weeklyHours: 4,
  theoryHours: 3,
  practiceHours: 1,
  absenceLimitPercent: 30,
  semesterWeeks: 14,
  practiceAbsenceLimitPercent: null,
  passingGrade: 50,
  finalMinGrade: null,
};

const TS = '2026-01-01T00:00:00.000Z';

/** Alt repository'ler henüz yok; test verisini ham SQL ile ekler. */
async function seedChildren(db: SqlExecutor, courseId: string, tag: string) {
  const base = [TS, TS, null];
  await db.runAsync(
    'INSERT INTO grade_components (id, createdAt, updatedAt, deletedAt, courseId, name, weight) VALUES (?,?,?,?,?,?,?)',
    [`gc-${tag}`, ...base, courseId, 'Vize', 40],
  );
  await db.runAsync(
    'INSERT INTO absences (id, createdAt, updatedAt, deletedAt, courseId, date, hours, type) VALUES (?,?,?,?,?,?,?,?)',
    [`ab-${tag}`, ...base, courseId, TS, 2, 'theory'],
  );
  await db.runAsync(
    'INSERT INTO focus_sessions (id, createdAt, updatedAt, deletedAt, courseId, startedAt, plannedEndAt, durationMin, type) VALUES (?,?,?,?,?,?,?,?,?)',
    [`fs-${tag}`, ...base, courseId, TS, TS, 25, 'work'],
  );
}

function deletedAt(db: SqlExecutor, table: string, id: string) {
  return db
    .getFirstAsync<{ deletedAt: string | null }>(`SELECT deletedAt FROM ${table} WHERE id = ?`, [id])
    .then((r) => r?.deletedAt);
}

async function setup(wrap?: (db: SqlExecutor) => SqlExecutor) {
  const raw = await createTestDb();
  const deps = createTestDeps();
  const repo = new SqliteCourseRepository(wrap ? wrap(raw) : raw, deps);
  return { raw, repo, deps };
}

describe('SqliteCourseRepository.softDelete (kaskad)', () => {
  it('dersi ve üç tablodaki bağlı kayıtları aynı deletedAt ile siler', async () => {
    const { raw, repo, deps } = await setup();
    const c = await repo.create(course);
    await seedChildren(raw, c.id, 'a');
    deps.tick();
    await repo.softDelete(c.id);

    const stamp = '2026-01-01T00:01:00.000Z';
    expect(await deletedAt(raw, 'courses', c.id)).toBe(stamp);
    expect(await deletedAt(raw, 'grade_components', 'gc-a')).toBe(stamp);
    expect(await deletedAt(raw, 'absences', 'ab-a')).toBe(stamp);
    expect(await deletedAt(raw, 'focus_sessions', 'fs-a')).toBe(stamp);
    expect(await repo.list()).toHaveLength(0);
  });

  it('başka dersin kayıtlarına dokunmaz', async () => {
    const { raw, repo } = await setup();
    const a = await repo.create(course);
    const b = await repo.create({ ...course, name: 'Fizik' });
    await seedChildren(raw, a.id, 'a');
    await seedChildren(raw, b.id, 'b');
    await repo.softDelete(a.id);

    expect(await deletedAt(raw, 'courses', b.id)).toBeNull();
    expect(await deletedAt(raw, 'grade_components', 'gc-b')).toBeNull();
    expect(await deletedAt(raw, 'absences', 'ab-b')).toBeNull();
    expect(await deletedAt(raw, 'focus_sessions', 'fs-b')).toBeNull();
  });

  it('dersi olmayan (courseId boş) odak oturumuna dokunmaz', async () => {
    const { raw, repo } = await setup();
    const c = await repo.create(course);
    await raw.runAsync(
      'INSERT INTO focus_sessions (id, createdAt, updatedAt, deletedAt, courseId, startedAt, plannedEndAt, durationMin, type) VALUES (?,?,?,?,?,?,?,?,?)',
      ['fs-free', TS, TS, null, null, TS, TS, 25, 'work'],
    );
    await repo.softDelete(c.id);
    expect(await deletedAt(raw, 'focus_sessions', 'fs-free')).toBeNull();
  });

  it('daha önce silinmiş alt kaydın deletedAt değerini korur', async () => {
    const { raw, repo, deps } = await setup();
    const c = await repo.create(course);
    await seedChildren(raw, c.id, 'a');
    const early = '2025-12-31T00:00:00.000Z';
    await raw.runAsync('UPDATE absences SET deletedAt = ? WHERE id = ?', [early, 'ab-a']);
    deps.tick();
    await repo.softDelete(c.id);
    expect(await deletedAt(raw, 'absences', 'ab-a')).toBe(early);
  });

  it('silinmiş ders için no-op: ikinci çağrı deletedAt değerini değiştirmez', async () => {
    const { raw, repo, deps } = await setup();
    const c = await repo.create(course);
    await repo.softDelete(c.id);
    const first = await deletedAt(raw, 'courses', c.id);
    deps.tick();
    await expect(repo.softDelete(c.id)).resolves.toBeUndefined();
    expect(await deletedAt(raw, 'courses', c.id)).toBe(first);
  });

  it('olmayan id için hata vermez', async () => {
    const { repo } = await setup();
    await expect(repo.softDelete('yok')).resolves.toBeUndefined();
  });

  it('kaskad ortasında hata olursa hiçbir kayıt silinmez (rollback)', async () => {
    const failing = (db: SqlExecutor): SqlExecutor => ({
      execAsync: (sql) => db.execAsync(sql),
      getFirstAsync: (sql, p) => db.getFirstAsync(sql, p),
      getAllAsync: (sql, p) => db.getAllAsync(sql, p),
      runAsync: (sql, p) =>
        sql.startsWith('UPDATE absences') ? Promise.reject(new Error('disk hatası')) : db.runAsync(sql, p),
    });
    const { raw, repo } = await setup(failing);
    const c = await repo.create(course);
    await seedChildren(raw, c.id, 'a');

    await expect(repo.softDelete(c.id)).rejects.toThrow('disk hatası');

    expect(await deletedAt(raw, 'courses', c.id)).toBeNull();
    expect(await deletedAt(raw, 'grade_components', 'gc-a')).toBeNull();
    expect(await deletedAt(raw, 'absences', 'ab-a')).toBeNull();
    expect(await deletedAt(raw, 'focus_sessions', 'fs-a')).toBeNull();
    expect(await repo.getById(c.id)).not.toBeNull();
  });
});
