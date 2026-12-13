import { createRepositories } from '..';
import type { SqlExecutor } from '../../migrations/types';
import { runInTransaction } from '../../transaction';
import { SqliteGradeComponentRepository } from '../sqliteGradeComponentRepository';
import { createTestDb, createTestDeps } from '../testUtils/testDb';

async function setup() {
  const db = await createTestDb();
  const deps = createTestDeps();
  const repos = createRepositories(db, deps);
  const mk = (name: string) =>
    repos.courses.create({
      name, term: null, weeklyHours: 4, theoryHours: 4, practiceHours: 0,
      absenceLimitPercent: 30, semesterWeeks: 14, practiceAbsenceLimitPercent: null, passingGrade: 60, finalMinGrade: 50,
    });
  const a = await mk('A');
  const b = await mk('B');
  const add = (courseId: string, kind: 'regular' | 'final' | 'makeup', score: number | null = null) =>
    repos.gradeComponents.create({ courseId, name: kind, weight: kind === 'makeup' ? 0 : 50, score, kind });
  return { db, deps, repos, a, b, add };
}
const alive = async (r: ReturnType<typeof createRepositories>, courseId: string) =>
  (await r.gradeComponents.listByCourse(courseId)).map((c) => c.kind);

describe('final silme kaskadı', () => {
  it('final silinince aktif makeup aynı zaman damgasıyla gizlenir; regular kalır', async () => {
    const { repos, deps, a, add } = await setup();
    await add(a.id, 'regular');
    const f = await add(a.id, 'final');
    const m = await add(a.id, 'makeup', 70);
    deps.tick();
    await repos.gradeComponents.softDelete(f.id);
    expect(await alive(repos, a.id)).toEqual(['regular']);
    const fRow = await repos.gradeComponents.getById(f.id, { includeDeleted: true });
    const mRow = await repos.gradeComponents.getById(m.id, { includeDeleted: true });
    expect(mRow?.deletedAt).toBe(fRow?.deletedAt);
    expect(mRow?.deletedAt).not.toBeNull();
  });

  it('makeup tek başına silinince final dokunulmaz', async () => {
    const { repos, a, add } = await setup();
    await add(a.id, 'final');
    const m = await add(a.id, 'makeup');
    await repos.gradeComponents.softDelete(m.id);
    expect(await alive(repos, a.id)).toEqual(['final']);
  });

  it('başka dersin makeup\'ı etkilenmez', async () => {
    const { repos, a, b, add } = await setup();
    const f = await add(a.id, 'final');
    await add(b.id, 'final');
    await add(b.id, 'makeup');
    await repos.gradeComponents.softDelete(f.id);
    expect(await alive(repos, b.id)).toEqual(['final', 'makeup']);
  });

  it('zaten silinmiş makeup\'ın deletedAt değeri korunur', async () => {
    const { repos, deps, a, add } = await setup();
    const f = await add(a.id, 'final');
    const m = await add(a.id, 'makeup');
    await repos.gradeComponents.softDelete(m.id);
    const first = (await repos.gradeComponents.getById(m.id, { includeDeleted: true }))?.deletedAt;
    deps.tick();
    await repos.gradeComponents.softDelete(f.id);
    expect((await repos.gradeComponents.getById(m.id, { includeDeleted: true }))?.deletedAt).toBe(first);
  });

  it('derste başka aktif final kalmışsa makeup silinmez (merge yinelemesi)', async () => {
    const { db, repos, a, add } = await setup();
    const f = await add(a.id, 'final');
    await add(a.id, 'makeup');
    await db.runAsync(
      "INSERT INTO grade_components (id, createdAt, updatedAt, deletedAt, courseId, name, weight, score, kind) VALUES ('dup', 'x', 'x', NULL, ?, 'F2', 50, NULL, 'final')",
      [a.id],
    );
    await repos.gradeComponents.softDelete(f.id);
    expect((await alive(repos, a.id)).sort()).toEqual(['final', 'makeup']);
    await repos.gradeComponents.softDelete('dup');
    expect(await alive(repos, a.id)).toEqual([]);
  });

  it('zaten silinmiş final için no-op', async () => {
    const { repos, a, add } = await setup();
    const f = await add(a.id, 'final');
    await repos.gradeComponents.softDelete(f.id);
    const m = await add(a.id, 'makeup').catch(() => null); // final yok → reddedilir
    expect(m).toBeNull();
    await expect(repos.gradeComponents.softDelete(f.id)).resolves.toBeUndefined();
  });

  it('kaskad hata verirse final de silinmez (rollback)', async () => {
    const { db, deps, repos, a, add } = await setup();
    const f = await add(a.id, 'final');
    await add(a.id, 'makeup');
    const failing: SqlExecutor = {
      ...db,
      execAsync: (s) => db.execAsync(s),
      getFirstAsync: (s, p) => db.getFirstAsync(s, p),
      getAllAsync: (s, p) => db.getAllAsync(s, p),
      runAsync: (s, p) => (s.includes("kind = 'makeup'") ? Promise.reject(new Error('boom')) : db.runAsync(s, p)),
    };
    const repo = new SqliteGradeComponentRepository(failing, deps);
    await expect(repo.softDelete(f.id)).rejects.toThrow('boom');
    expect(await alive(repos, a.id)).toEqual(['final', 'makeup']);
  });

  it('dış transaction içinde savepoint olarak katılır; dış hata hepsini geri alır', async () => {
    const { db, deps, repos, a, add } = await setup();
    const f = await add(a.id, 'final');
    await add(a.id, 'makeup');
    await expect(
      runInTransaction(db, async (tx) => {
        await new SqliteGradeComponentRepository(tx, deps).softDelete(f.id);
        throw new Error('dış hata');
      }),
    ).rejects.toThrow('dış hata');
    expect(await alive(repos, a.id)).toEqual(['final', 'makeup']);
  });
});
