import { SqliteCourseRepository } from '../sqliteCourseRepository';
import { SqliteGradeComponentRepository } from '../sqliteGradeComponentRepository';
import { createTestDb, createTestDeps } from '../testUtils/testDb';

const course = {
  name: 'Matematik', term: null, weeklyHours: 4, theoryHours: 3, practiceHours: 1,
  absenceLimitPercent: 30, semesterWeeks: 14, practiceAbsenceLimitPercent: null, passingGrade: 60, finalMinGrade: 50,
};

describe('createWithDefaults', () => {
  it('dersle birlikte Vize %40 ve Final %60 ekler', async () => {
    const db = await createTestDb();
    const deps = createTestDeps();
    const created = await new SqliteCourseRepository(db, deps).createWithDefaults(course);
    const list = await new SqliteGradeComponentRepository(db, deps).listByCourse(created.id);
    expect(list.map((c) => [c.name, c.kind, c.weight, c.score])).toEqual([
      ['Vize', 'regular', 40, null],
      ['Final', 'final', 60, null],
    ]);
  });

  it('bileşen eklenemezse ders de oluşmaz (rollback)', async () => {
    const db = await createTestDb();
    const deps = createTestDeps();
    const courses = new SqliteCourseRepository(db, deps);
    await db.execAsync('DROP TABLE grade_components');
    await expect(courses.createWithDefaults(course)).rejects.toThrow();
    expect(await courses.list()).toHaveLength(0);
  });
});
