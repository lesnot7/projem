import type { SqlExecutor } from './migrations/types';

/** `runInTransaction`'ın verdiği executor'lar: iç içe çağrıyı tanımak için işaretlenir. */
const txOwners = new WeakSet<SqlExecutor>();
/** Kök bağlantı başına sıra: aynı bağlantıda iki kök transaction iç içe girmesin. */
const queues = new WeakMap<SqlExecutor, Promise<unknown>>();
let savepointSeq = 0;

function markTx(root: SqlExecutor): SqlExecutor {
  const tx: SqlExecutor = {
    execAsync: (sql) => root.execAsync(sql),
    runAsync: (sql, params) => root.runAsync(sql, params),
    getFirstAsync: (sql, params) => root.getFirstAsync(sql, params),
    getAllAsync: (sql, params) => root.getAllAsync(sql, params),
  };
  txOwners.add(tx);
  return tx;
}

function enqueue<T>(db: SqlExecutor, task: () => Promise<T>): Promise<T> {
  const previous = queues.get(db) ?? Promise.resolve();
  const run = previous.then(task);
  queues.set(db, run.catch(() => undefined)); // hata sıradaki işi engellemesin
  return run;
}

/** Rollback'in kendi hatası, asıl hatayı gizlemesin. */
async function rollback(db: SqlExecutor, sql: string): Promise<void> {
  await db.execAsync(sql).catch(() => undefined);
}

async function runRoot<T>(db: SqlExecutor, fn: (tx: SqlExecutor) => Promise<T>): Promise<T> {
  await db.execAsync('BEGIN');
  try {
    const result = await fn(markTx(db));
    await db.execAsync('COMMIT');
    return result;
  } catch (error) {
    await rollback(db, 'ROLLBACK');
    throw error;
  }
}

async function runNested<T>(tx: SqlExecutor, fn: (tx: SqlExecutor) => Promise<T>): Promise<T> {
  const name = `sp_${++savepointSeq}`;
  await tx.execAsync(`SAVEPOINT ${name}`);
  try {
    const result = await fn(markTx(tx));
    await tx.execAsync(`RELEASE ${name}`);
    return result;
  } catch (error) {
    await rollback(tx, `ROLLBACK TO ${name}`);
    await rollback(tx, `RELEASE ${name}`);
    throw error;
  }
}

/**
 * `fn`'i tek transaction'da çalıştırır: hata olursa tamamı geri alınır.
 *
 * - Kök bağlantıyla çağrılırsa `BEGIN/COMMIT/ROLLBACK` kullanır; eşzamanlı kök çağrılar
 *   sıraya girer.
 * - `fn`'e verilen `tx` ile çağrılırsa (iç içe) `SAVEPOINT` kullanır: iç hata yakalanırsa
 *   yalnızca iç işler geri alınır, dış transaction devam eder.
 *
 * Transaction içinde SQL ve repository çağrıları **`tx` üzerinden** yapılmalıdır
 * (`new SqliteCourseRepository(tx, deps)`). `fn` içinde kök bağlantıyla tekrar
 * `runInTransaction` çağırmak kendi kendini bekler (kilitlenir).
 */
export function runInTransaction<T>(
  db: SqlExecutor,
  fn: (tx: SqlExecutor) => Promise<T>,
): Promise<T> {
  if (txOwners.has(db)) return runNested(db, fn);
  return enqueue(db, () => runRoot(db, fn));
}
