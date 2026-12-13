import { createRepositories } from '..';
import { createTestDb, createTestDeps } from '../testUtils/testDb';
import { NotFoundError } from '../types';

async function setup() {
  const db = await createTestDb();
  const repos = createRepositories(db, createTestDeps());
  const mk = (name: string) =>
    repos.courses.create({
      name, term: null, weeklyHours: 4, theoryHours: 4, practiceHours: 0,
      absenceLimitPercent: 30, semesterWeeks: 14, practiceAbsenceLimitPercent: null, passingGrade: 60, finalMinGrade: 50,
    });
  const a = await mk('A');
  const b = await mk('B');
  const vize = await repos.gradeComponents.create({ courseId: a.id, name: 'Vize', weight: 40, score: null });
  return { db, repos, a, b, vize };
}

describe('update kuralları', () => {
  it('kind değişikliği KIND_IMMUTABLE ile reddedilir; kayıt değişmez', async () => {
    const { repos, vize } = await setup();
    const p = repos.gradeComponents.update(vize.id, { kind: 'final', score: 90 });
    await expect(p).rejects.toThrow('Sınav / ödev türü değiştirilemez.');
    await expect(p).rejects.toMatchObject({ code: 'KIND_IMMUTABLE' });
    expect((await repos.gradeComponents.getById(vize.id))?.score).toBeNull();
  });

  it('courseId değişikliği COURSE_IMMUTABLE ile reddedilir', async () => {
    const { repos, b, vize } = await setup();
    const p = repos.gradeComponents.update(vize.id, { courseId: b.id });
    await expect(p).rejects.toMatchObject({ code: 'COURSE_IMMUTABLE' });
    await expect(p).rejects.toThrow('Kayıt başka derse taşınamaz.');
    expect((await repos.gradeComponents.getById(vize.id))?.courseId).not.toBe(b.id);
  });

  it('aynı kind/courseId değerini göndermek zararsızdır', async () => {
    const { repos, a, vize } = await setup();
    const r = await repos.gradeComponents.update(vize.id, { kind: 'regular', courseId: a.id, score: 55 });
    expect(r.score).toBe(55);
  });

  it('aralık dışı not/ağırlık reddedilir, uçlar kabul edilir', async () => {
    const { repos, vize } = await setup();
    await expect(repos.gradeComponents.update(vize.id, { score: 101 })).rejects.toMatchObject({ code: 'INVALID_SCORE' });
    await expect(repos.gradeComponents.update(vize.id, { weight: -5 })).rejects.toMatchObject({ code: 'INVALID_WEIGHT' });
    expect((await repos.gradeComponents.update(vize.id, { score: 0, weight: 100 })).weight).toBe(100);
    expect((await repos.gradeComponents.update(vize.id, { score: null })).score).toBeNull();
  });

  it('yinelenen final olan derste not girilebilir (tür kuralları sorulmaz)', async () => {
    const { db, repos, a } = await setup();
    const f = await repos.gradeComponents.create({ courseId: a.id, name: 'F', weight: 60, score: null, kind: 'final' });
    await db.runAsync(
      "INSERT INTO grade_components (id, createdAt, updatedAt, deletedAt, courseId, name, weight, score, kind) VALUES ('dup', 'x', 'x', NULL, ?, 'F2', 60, NULL, 'final')",
      [a.id],
    );
    expect((await repos.gradeComponents.update(f.id, { score: 45 })).score).toBe(45);
    expect((await repos.gradeComponents.update('dup', { score: 50 })).score).toBe(50);
  });

  it('makeup ağırlığı güncellemede de 0 kalır', async () => {
    const { repos, a } = await setup();
    await repos.gradeComponents.create({ courseId: a.id, name: 'F', weight: 60, score: null, kind: 'final' });
    const m = await repos.gradeComponents.create({ courseId: a.id, name: 'B', weight: 0, score: null, kind: 'makeup' });
    expect((await repos.gradeComponents.update(m.id, { weight: 25, score: 70 })).weight).toBe(0);
  });

  it('yok ya da silinmiş kayıtta NotFoundError', async () => {
    const { repos, vize } = await setup();
    await expect(repos.gradeComponents.update('yok', { score: 1 })).rejects.toBeInstanceOf(NotFoundError);
    await repos.gradeComponents.softDelete(vize.id);
    await expect(repos.gradeComponents.update(vize.id, { score: 1 })).rejects.toBeInstanceOf(NotFoundError);
  });
});
