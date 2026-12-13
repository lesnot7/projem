import type { Absence, FocusSession } from '../../../types/entities';
import { SqliteAbsenceRepository } from '../sqliteAbsenceRepository';
import { SqliteCourseRepository } from '../sqliteCourseRepository';
import { SqliteFocusSessionRepository } from '../sqliteFocusSessionRepository';
import { SqliteGradeComponentRepository } from '../sqliteGradeComponentRepository';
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

async function setup() {
  const db = await createTestDb();
  const deps = createTestDeps();
  const courses = new SqliteCourseRepository(db, deps);
  const a = await courses.create(course);
  const b = await courses.create({ ...course, name: 'Fizik' });
  return {
    courses,
    a,
    b,
    deps,
    components: new SqliteGradeComponentRepository(db, deps),
    absences: new SqliteAbsenceRepository(db, deps),
    sessions: new SqliteFocusSessionRepository(db, deps),
  };
}

const abs = (courseId: string, date: string): Omit<Absence, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'> => ({
  courseId,
  date,
  hours: 2,
  type: 'theory',
  note: null,
});

const sess = (courseId: string | null, startedAt: string): Omit<FocusSession, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'> => ({
  courseId,
  startedAt,
  plannedEndAt: startedAt,
  completedAt: null,
  durationMin: 25,
  type: 'work',
});

describe('GradeComponentRepository', () => {
  it('listByCourse: yalnızca o dersin, silinmemiş kayıtlarını eklenme sırasıyla döner', async () => {
    const { components, a, b, deps } = await setup();
    const vize = await components.create({ courseId: a.id, name: 'Vize', weight: 40, score: null });
    deps.tick();
    await components.create({ courseId: a.id, name: 'Final', weight: 60, score: 70 });
    await components.create({ courseId: b.id, name: 'Vize', weight: 100, score: null });
    deps.tick();
    const odev = await components.create({ courseId: a.id, name: 'Ödev', weight: 0, score: null });
    await components.softDelete(odev.id);

    const list = await components.listByCourse(a.id);
    expect(list.map((c) => c.name)).toEqual(['Vize', 'Final']);
    expect(list[0].id).toBe(vize.id);
    expect(list[1].score).toBe(70);
  });

  it('score null olarak saklanır ve güncellenebilir', async () => {
    const { components, a } = await setup();
    const c = await components.create({ courseId: a.id, name: 'Vize', weight: 40, score: null });
    expect(c.score).toBeNull();
    expect((await components.update(c.id, { score: 55 })).score).toBe(55);
  });

  it('olmayan courseId FK hatası verir', async () => {
    const { components } = await setup();
    await expect(
      components.create({ courseId: 'yok', name: 'Vize', weight: 40, score: null }),
    ).rejects.toThrow(/FOREIGN KEY/i);
  });
});

describe('AbsenceRepository', () => {
  it('listByCourse: en yeni tarih önce, silinenler ve diğer dersler hariç', async () => {
    const { absences, a, b } = await setup();
    await absences.create(abs(a.id, '2026-03-01T08:00:00.000Z'));
    const newest = await absences.create(abs(a.id, '2026-03-10T08:00:00.000Z'));
    const removed = await absences.create(abs(a.id, '2026-03-05T08:00:00.000Z'));
    await absences.create(abs(b.id, '2026-03-20T08:00:00.000Z'));
    await absences.softDelete(removed.id);

    const list = await absences.listByCourse(a.id);
    expect(list.map((x) => x.date)).toEqual(['2026-03-10T08:00:00.000Z', '2026-03-01T08:00:00.000Z']);
    expect(list[0].id).toBe(newest.id);
  });

  it('geçersiz type CHECK hatası verir', async () => {
    const { absences, a } = await setup();
    const bad = { ...abs(a.id, '2026-03-01T08:00:00.000Z'), type: 'lab' } as unknown as Absence;
    await expect(absences.create(bad)).rejects.toThrow(/CHECK/i);
  });

  it('olmayan courseId FK hatası verir', async () => {
    const { absences } = await setup();
    await expect(absences.create(abs('yok', '2026-03-01T08:00:00.000Z'))).rejects.toThrow(/FOREIGN KEY/i);
  });
});

describe('FocusSessionRepository', () => {
  it('listByCourse: en yeni önce, courseId filtreli', async () => {
    const { sessions, a, b } = await setup();
    await sessions.create(sess(a.id, '2026-04-01T09:00:00.000Z'));
    await sessions.create(sess(a.id, '2026-04-02T09:00:00.000Z'));
    await sessions.create(sess(b.id, '2026-04-03T09:00:00.000Z'));
    await sessions.create(sess(null, '2026-04-04T09:00:00.000Z'));

    const list = await sessions.listByCourse(a.id);
    expect(list.map((s) => s.startedAt)).toEqual(['2026-04-02T09:00:00.000Z', '2026-04-01T09:00:00.000Z']);
  });

  it('courseId null ile oturum oluşturulabilir', async () => {
    const { sessions } = await setup();
    const s = await sessions.create(sess(null, '2026-04-04T09:00:00.000Z'));
    expect(s.courseId).toBeNull();
  });

  it('listByRange: alt sınır dahil, üst sınır hariç; silinenler hariç; eskiden yeniye', async () => {
    const { sessions, a } = await setup();
    await sessions.create(sess(a.id, '2026-04-01T23:59:59.999Z')); // aralık dışı
    await sessions.create(sess(a.id, '2026-04-02T00:00:00.000Z')); // alt sınır: dahil
    const mid = await sessions.create(sess(null, '2026-04-02T12:00:00.000Z'));
    await sessions.create(sess(a.id, '2026-04-03T00:00:00.000Z')); // üst sınır: hariç
    const gone = await sessions.create(sess(a.id, '2026-04-02T15:00:00.000Z'));
    await sessions.softDelete(gone.id);

    const list = await sessions.listByRange('2026-04-02T00:00:00.000Z', '2026-04-03T00:00:00.000Z');
    expect(list.map((s) => s.startedAt)).toEqual(['2026-04-02T00:00:00.000Z', '2026-04-02T12:00:00.000Z']);
    expect(list[1].id).toBe(mid.id);
  });

  it('geçersiz type CHECK hatası verir', async () => {
    const { sessions, a } = await setup();
    const bad = { ...sess(a.id, '2026-04-01T09:00:00.000Z'), type: 'nap' } as unknown as FocusSession;
    await expect(sessions.create(bad)).rejects.toThrow(/CHECK/i);
  });

  it('olmayan courseId FK hatası verir', async () => {
    const { sessions } = await setup();
    await expect(sessions.create(sess('yok', '2026-04-01T09:00:00.000Z'))).rejects.toThrow(/FOREIGN KEY/i);
  });
});
