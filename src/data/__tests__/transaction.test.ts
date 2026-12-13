import type { SqlExecutor } from '../migrations/types';
import { SqliteCourseRepository } from '../repositories/sqliteCourseRepository';
import { createTestDb, createTestDeps } from '../repositories/testUtils/testDb';
import { runInTransaction } from '../transaction';

async function setup() {
  const db = await createTestDb();
  await db.execAsync('CREATE TABLE t (v TEXT)');
  const add = (e: SqlExecutor, v: string) => e.runAsync('INSERT INTO t (v) VALUES (?)', [v]);
  const values = async () =>
    (await db.getAllAsync<{ v: string }>('SELECT v FROM t ORDER BY rowid', [])).map((r) => r.v);
  return { db, add, values };
}

/** Çağrıları kaydeden, istenen SQL'de hata veren executor. */
function spy(db: SqlExecutor, failOn?: string) {
  const log: string[] = [];
  const executor: SqlExecutor = {
    ...db,
    execAsync: async (sql) => {
      log.push(sql);
      if (failOn && sql === failOn) throw new Error(`${failOn} hatası`);
      return db.execAsync(sql);
    },
    runAsync: (sql, p) => db.runAsync(sql, p),
    getFirstAsync: (sql, p) => db.getFirstAsync(sql, p),
    getAllAsync: (sql, p) => db.getAllAsync(sql, p),
  };
  return { executor, log };
}

describe('runInTransaction', () => {
  it('başarılıysa sonucu döner ve yazıları kalıcı yapar', async () => {
    const { db, add, values } = await setup();
    const result = await runInTransaction(db, async (tx) => {
      await add(tx, 'a');
      return 42;
    });
    expect(result).toBe(42);
    expect(await values()).toEqual(['a']);
  });

  it('hata olursa tümünü geri alır ve hatayı olduğu gibi fırlatır', async () => {
    const { db, add, values } = await setup();
    await expect(
      runInTransaction(db, async (tx) => {
        await add(tx, 'a');
        throw new Error('patladı');
      }),
    ).rejects.toThrow('patladı');
    expect(await values()).toEqual([]);
  });

  it('iç içe: iç hata yakalanırsa yalnızca iç işler geri alınır (savepoint)', async () => {
    const { db, add, values } = await setup();
    await runInTransaction(db, async (outer) => {
      await add(outer, 'a');
      await runInTransaction(outer, async (inner) => {
        await add(inner, 'b');
        throw new Error('iç hata');
      }).catch(() => undefined);
      await add(outer, 'c');
    });
    expect(await values()).toEqual(['a', 'c']);
  });

  it('iç içe: iç başarı + dış hata → hepsi geri alınır', async () => {
    const { db, add, values } = await setup();
    await expect(
      runInTransaction(db, async (outer) => {
        await runInTransaction(outer, (inner) => add(inner, 'b'));
        throw new Error('dış hata');
      }),
    ).rejects.toThrow('dış hata');
    expect(await values()).toEqual([]);
  });

  it('iç hata yakalanmazsa dışa yayılır ve her şey geri alınır', async () => {
    const { db, add, values } = await setup();
    await expect(
      runInTransaction(db, async (outer) => {
        await add(outer, 'a');
        await runInTransaction(outer, async () => {
          throw new Error('iç hata');
        });
      }),
    ).rejects.toThrow('iç hata');
    expect(await values()).toEqual([]);
  });

  it('üç seviye: ortadaki hata, onun ve içindeki işleri geri alır; dıştakiler kalır', async () => {
    const { db, add, values } = await setup();
    await runInTransaction(db, async (l1) => {
      await add(l1, '1');
      await runInTransaction(l1, async (l2) => {
        await add(l2, '2');
        await runInTransaction(l2, (l3) => add(l3, '3'));
        throw new Error('orta hata');
      }).catch(() => undefined);
      await add(l1, '4');
    });
    expect(await values()).toEqual(['1', '4']);
  });

  it('eşzamanlı kök çağrılar sıraya girer; biri hata verse diğeri çalışır', async () => {
    const { db, add, values } = await setup();
    const events: string[] = [];
    const job = (name: string, fail = false) =>
      runInTransaction(db, async (tx) => {
        events.push(`${name}:başla`);
        await add(tx, name);
        await new Promise((r) => setTimeout(r, 5));
        events.push(`${name}:bitir`);
        if (fail) throw new Error(`${name} hatası`);
      });

    const results = await Promise.allSettled([job('a', true), job('b'), job('c')]);
    expect(results.map((r) => r.status)).toEqual(['rejected', 'fulfilled', 'fulfilled']);
    expect(events).toEqual(['a:başla', 'a:bitir', 'b:başla', 'b:bitir', 'c:başla', 'c:bitir']);
    expect(await values()).toEqual(['b', 'c']);
  });

  it('ROLLBACK da hata verse asıl hata gizlenmez', async () => {
    const { db, add } = await setup();
    const { executor } = spy(db, 'ROLLBACK');
    await expect(
      runInTransaction(executor, async (tx) => {
        await add(tx, 'a');
        throw new Error('asıl hata');
      }),
    ).rejects.toThrow('asıl hata');
    await db.execAsync('ROLLBACK').catch(() => undefined); // test DB'sini temizle
  });

  it('COMMIT başarısız olursa geri alma denenir ve hata fırlatılır', async () => {
    const { db, add, values } = await setup();
    const { executor, log } = spy(db, 'COMMIT');
    await expect(runInTransaction(executor, (tx) => add(tx, 'a'))).rejects.toThrow('COMMIT hatası');
    expect(log).toEqual(['BEGIN', 'COMMIT', 'ROLLBACK']);
    expect(await values()).toEqual([]);
  });
});

describe('runInTransaction + SqliteCourseRepository.softDelete', () => {
  const course = {
    name: 'Matematik', term: null, weeklyHours: 4, theoryHours: 3, practiceHours: 1,
    absenceLimitPercent: 30, semesterWeeks: 14, practiceAbsenceLimitPercent: null, passingGrade: 50, finalMinGrade: null,
  };

  it('dış transaction içinde çalışır; dış hata ders silmeyi de geri alır', async () => {
    const db = await createTestDb();
    const deps = createTestDeps();
    const c = await new SqliteCourseRepository(db, deps).create(course);

    await expect(
      runInTransaction(db, async (tx) => {
        await new SqliteCourseRepository(tx, deps).softDelete(c.id);
        throw new Error('içe aktarma hatası');
      }),
    ).rejects.toThrow('içe aktarma hatası');
    expect(await new SqliteCourseRepository(db, deps).getById(c.id)).not.toBeNull();
  });

  it('dış transaction başarılıysa ders silinmiş kalır', async () => {
    const db = await createTestDb();
    const deps = createTestDeps();
    const c = await new SqliteCourseRepository(db, deps).create(course);

    await runInTransaction(db, (tx) => new SqliteCourseRepository(tx, deps).softDelete(c.id));
    expect(await new SqliteCourseRepository(db, deps).getById(c.id)).toBeNull();
  });
});
