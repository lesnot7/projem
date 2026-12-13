import { createRepositories } from '..';
import { createTestDb, createTestDeps } from '../testUtils/testDb';
import { ComponentRuleError } from '../types';

async function setup() {
  const db = await createTestDb();
  const repos = createRepositories(db, createTestDeps());
  const mk = (name: string) =>
    repos.courses.create({
      name, term: null, weeklyHours: 4, theoryHours: 4, practiceHours: 0,
      absenceLimitPercent: 30, semesterWeeks: 14, practiceAbsenceLimitPercent: null, passingGrade: 60, finalMinGrade: 50,
    });
  return { db, repos, a: await mk('A'), b: await mk('B') };
}
const base = { name: 'X', weight: 40, score: null };

describe('create kuralları', () => {
  it('ikinci final reddedilir (Türkçe mesaj, kod) ve satır eklenmez', async () => {
    const { repos, a } = await setup();
    await repos.gradeComponents.create({ ...base, courseId: a.id, kind: 'final' });
    const p = repos.gradeComponents.create({ ...base, courseId: a.id, kind: 'final' });
    await expect(p).rejects.toThrow('Bir derste en fazla bir Final olabilir.');
    await expect(p).rejects.toMatchObject({ code: 'DUPLICATE_FINAL' });
    expect(await repos.gradeComponents.listByCourse(a.id)).toHaveLength(1);
  });

  it('ikinci makeup reddedilir', async () => {
    const { repos, a } = await setup();
    await repos.gradeComponents.create({ ...base, courseId: a.id, kind: 'final' });
    await repos.gradeComponents.create({ ...base, courseId: a.id, kind: 'makeup' });
    await expect(
      repos.gradeComponents.create({ ...base, courseId: a.id, kind: 'makeup' }),
    ).rejects.toMatchObject({ code: 'DUPLICATE_MAKEUP' });
  });

  it('final yokken makeup reddedilir', async () => {
    const { repos, a } = await setup();
    await repos.gradeComponents.create({ ...base, courseId: a.id });
    const p = repos.gradeComponents.create({ ...base, courseId: a.id, kind: 'makeup' });
    await expect(p).rejects.toBeInstanceOf(ComponentRuleError);
    await expect(p).rejects.toMatchObject({ code: 'MAKEUP_WITHOUT_FINAL' });
  });

  it('silinmiş final sayılmaz: yenisi eklenebilir', async () => {
    const { repos, a } = await setup();
    const f = await repos.gradeComponents.create({ ...base, courseId: a.id, kind: 'final' });
    await repos.gradeComponents.softDelete(f.id);
    await expect(
      repos.gradeComponents.create({ ...base, courseId: a.id, kind: 'final' }),
    ).resolves.toMatchObject({ kind: 'final' });
  });

  it('başka dersteki final karışmaz', async () => {
    const { repos, a, b } = await setup();
    await repos.gradeComponents.create({ ...base, courseId: a.id, kind: 'final' });
    await expect(
      repos.gradeComponents.create({ ...base, courseId: b.id, kind: 'final' }),
    ).resolves.toBeDefined();
  });

  it('aralık dışı not/ağırlık reddedilir, uçlar kabul edilir', async () => {
    const { repos, a } = await setup();
    await expect(repos.gradeComponents.create({ ...base, courseId: a.id, score: 100.5 }))
      .rejects.toMatchObject({ code: 'INVALID_SCORE' });
    await expect(repos.gradeComponents.create({ ...base, courseId: a.id, weight: -1 }))
      .rejects.toMatchObject({ code: 'INVALID_WEIGHT' });
    await repos.gradeComponents.create({ ...base, courseId: a.id, score: 0, weight: 0 });
    await repos.gradeComponents.create({ ...base, courseId: a.id, score: 100, weight: 100 });
    expect(await repos.gradeComponents.listByCourse(a.id)).toHaveLength(2);
  });

  it('makeup ağırlığı her zaman 0 kaydedilir', async () => {
    const { repos, a } = await setup();
    await repos.gradeComponents.create({ ...base, courseId: a.id, kind: 'final' });
    const m = await repos.gradeComponents.create({ ...base, courseId: a.id, kind: 'makeup', weight: 30 });
    expect(m.weight).toBe(0);
  });

  it('merge\'den kalan yinelenen final, regular eklemeyi engellemez', async () => {
    const { repos, a, db } = await setup();
    await repos.gradeComponents.create({ ...base, courseId: a.id, kind: 'final' });
    // ham SQL ile ikinci final (import yolunun simülasyonu)
    await db.runAsync(
      "INSERT INTO grade_components (id, createdAt, updatedAt, deletedAt, courseId, name, weight, score, kind) VALUES ('dup', 'x', 'x', NULL, ?, 'F2', 60, NULL, 'final')",
      [a.id],
    );
    await expect(repos.gradeComponents.create({ ...base, courseId: a.id })).resolves.toBeDefined();
  });
});
