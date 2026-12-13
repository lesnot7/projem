import { createRepositories } from '..';
import { createTestDb, createTestDeps } from '../testUtils/testDb';

async function setup() {
  const db = await createTestDb();
  const repos = createRepositories(db, createTestDeps());
  const course = await repos.courses.create({
    name: 'Ders', term: null, weeklyHours: 4, theoryHours: 4, practiceHours: 0,
    absenceLimitPercent: 30, semesterWeeks: 14, practiceAbsenceLimitPercent: null, passingGrade: 60, finalMinGrade: 50,
  });
  return { repos, course };
}

describe('grade component kind', () => {
  it('kind verilmezse regular olur; verilirse kaydedilir', async () => {
    const { repos, course } = await setup();
    const vize = await repos.gradeComponents.create({ courseId: course.id, name: 'Vize', weight: 40, score: null });
    const final = await repos.gradeComponents.create({ courseId: course.id, name: 'Final', weight: 60, score: null, kind: 'final' });
    expect(vize.kind).toBe('regular');
    expect(final.kind).toBe('final');
  });

  it('kind oluşturulduktan sonra değiştirilemez; diğer alanlar güncellenir', async () => {
    const { repos, course } = await setup();
    const c = await repos.gradeComponents.create({ courseId: course.id, name: 'Vize', weight: 40, score: null });
    await expect(repos.gradeComponents.update(c.id, { kind: 'final' })).rejects.toThrow('Sınav / ödev türü değiştirilemez.');
    expect((await repos.gradeComponents.getById(c.id))?.kind).toBe('regular');
    expect((await repos.gradeComponents.update(c.id, { score: 55 })).score).toBe(55);
  });

  it('geçersiz kind veritabanı tarafından reddedilir', async () => {
    const { repos, course } = await setup();
    await expect(
      repos.gradeComponents.create({ courseId: course.id, name: 'X', weight: 1, score: null, kind: 'bonus' as never }),
    ).rejects.toThrow();
  });
});
