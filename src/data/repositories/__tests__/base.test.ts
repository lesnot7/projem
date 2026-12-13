import type { Course } from '../../../types/entities';
import { COURSE_COLUMNS } from '../columns';
import { SqliteRepository } from '../sqliteBase';
import { NotFoundError } from '../types';
import { createTestDb, createTestDeps } from '../testUtils/testDb';

const newCourse = {
  name: 'Matematik',
  term: '2026 Güz',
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
  const repo = new SqliteRepository<Course>(db, 'courses', COURSE_COLUMNS, deps);
  return { repo, deps, db };
}

describe('SqliteRepository (courses üzerinden)', () => {
  it('create: id ve zaman damgası üretir, deletedAt null', async () => {
    const { repo } = await setup();
    const c = await repo.create(newCourse);
    expect(c).toMatchObject({
      ...newCourse,
      id: 'id-1',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      deletedAt: null,
    });
  });

  it('getById: kaydı bulur, olmayan id için null döner', async () => {
    const { repo } = await setup();
    const c = await repo.create(newCourse);
    expect((await repo.getById(c.id))?.name).toBe('Matematik');
    expect(await repo.getById('yok')).toBeNull();
  });

  it('update: alanı ve updatedAt değerini değiştirir, createdAt sabit kalır', async () => {
    const { repo, deps } = await setup();
    const c = await repo.create(newCourse);
    deps.tick();
    const u = await repo.update(c.id, { name: 'Fizik', finalMinGrade: 40 });
    expect(u.name).toBe('Fizik');
    expect(u.finalMinGrade).toBe(40);
    expect(u.weeklyHours).toBe(4);
    expect(u.createdAt).toBe(c.createdAt);
    expect(u.updatedAt).toBe('2026-01-01T00:01:00.000Z');
  });

  it('update: olmayan kayıtta NotFoundError', async () => {
    const { repo } = await setup();
    await expect(repo.update('yok', { name: 'x' })).rejects.toBeInstanceOf(NotFoundError);
  });

  it('update: bilinmeyen alanı reddeder', async () => {
    const { repo } = await setup();
    const c = await repo.create(newCourse);
    const bad = { id: 'hack' } as unknown as Partial<typeof newCourse>;
    await expect(repo.update(c.id, bad)).rejects.toThrow(/güncellenemeyen/);
  });

  it('softDelete: satır fiziksel silinmez, deletedAt set edilir', async () => {
    const { repo, deps } = await setup();
    const c = await repo.create(newCourse);
    deps.tick();
    await repo.softDelete(c.id);
    const row = await repo.getById(c.id, { includeDeleted: true });
    expect(row?.deletedAt).toBe('2026-01-01T00:01:00.000Z');
    expect(row?.updatedAt).toBe('2026-01-01T00:01:00.000Z');
  });

  it('silinen kayıt list ve getById sonuçlarında görünmez', async () => {
    const { repo } = await setup();
    const a = await repo.create(newCourse);
    await repo.create({ ...newCourse, name: 'Kimya' });
    await repo.softDelete(a.id);
    expect((await repo.list()).map((c) => c.name)).toEqual(['Kimya']);
    expect(await repo.getById(a.id)).toBeNull();
    expect(await repo.list({ includeDeleted: true })).toHaveLength(2);
  });

  it('silinen kayıt güncellenemez', async () => {
    const { repo } = await setup();
    const c = await repo.create(newCourse);
    await repo.softDelete(c.id);
    await expect(repo.update(c.id, { name: 'x' })).rejects.toBeInstanceOf(NotFoundError);
  });

  it('softDelete: ikinci çağrı hata vermez ve deletedAt değişmez', async () => {
    const { repo, deps } = await setup();
    const c = await repo.create(newCourse);
    await repo.softDelete(c.id);
    const first = (await repo.getById(c.id, { includeDeleted: true }))?.deletedAt;
    deps.tick();
    await expect(repo.softDelete(c.id)).resolves.toBeUndefined();
    expect((await repo.getById(c.id, { includeDeleted: true }))?.deletedAt).toBe(first);
  });
});
