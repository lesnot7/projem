import { parseBackup, serializeBackup, type BackupFile } from '@/core/backup';
import { LATEST_SCHEMA_VERSION } from '../../migrations';
import type { SqlExecutor } from '../../migrations/types';
import { createRepositories } from '../../repositories';
import { createTestDb, createTestDeps } from '../../repositories/testUtils/testDb';
import { exportBackup } from '../exportBackup';
import { AutoBackupError } from '../fileStore';
import { importBackup } from '../importBackup';
import { BACKUP_TABLES } from '../tables';
import { FakeStore, NOW, cloneBackup, importDeps, seededDb } from '../testUtils/backupTestKit';

const LATER = '2026-12-31T00:00:00.000Z';

/** A'dan dışa aktarılmış, ayrıştırılmış yedek + temiz bir hedef veritabanı. */
async function scenario() {
  const source = await seededDb('a');
  const backup = await exportBackup(source.db, importDeps());
  const target = await createTestDb();
  return { backup, target, deps: importDeps() };
}

const roundtrip = (file: BackupFile) => {
  const r = parseBackup(serializeBackup(file), { supportedVersion: LATEST_SCHEMA_VERSION });
  if (!r.ok) throw new Error(r.error.message);
  return r.backup;
};

const count = (r: Awaited<ReturnType<typeof importBackup>>, k: 'added' | 'updated' | 'unchanged' | 'keptLocal' | 'hidden') =>
  Object.values(r).reduce((sum, c) => sum + c[k], 0);

describe('importBackup: temiz kuruluma geri yükleme', () => {
  it('tüm satırlar id ve zaman damgalarıyla birebir geri gelir (silinmişler dahil)', async () => {
    const { backup, target, deps } = await scenario();
    const result = await importBackup(target, roundtrip(backup), deps);

    const restored = await exportBackup(target, deps);
    expect(restored.data).toEqual(backup.data);
    expect(count(result, 'added')).toBe(
      BACKUP_TABLES.reduce((n, t) => n + backup.data[t.key].length, 0),
    );
    expect(count(result, 'updated') + count(result, 'unchanged') + count(result, 'keptLocal')).toBe(0);
  });

  it('veri boşken otomatik yedek yazılmaz; başarıdan sonra budama istenir', async () => {
    const { backup, target, deps } = await scenario();
    await importBackup(target, backup, deps);
    expect(deps.store.files.size).toBe(0);
    expect(deps.store.pruned).toEqual([5]);
  });

  it('geri yüklenen veriyi repository\'ler normal okur (silinen gizli, canlı görünür)', async () => {
    const { backup, target, deps } = await scenario();
    await importBackup(target, backup, deps);
    const repos = createRepositories(target, createTestDeps());
    expect((await repos.courses.list()).map((c) => c.name)).toEqual(['Matematik']);
    expect(await repos.settings.get('pomodoro.workMin')).toBe('25');
    expect(await repos.settings.get('old.key')).toBeNull();
  });
});

describe('importBackup: birleştirme (updatedAt kazanır, fiziksel silme yok)', () => {
  it('aynı yedeği ikinci kez yüklemek hiçbir şeyi değiştirmez', async () => {
    const { backup, target, deps } = await scenario();
    await importBackup(target, backup, deps);
    const before = await exportBackup(target, deps);

    const second = await importBackup(target, backup, deps);
    expect(count(second, 'added') + count(second, 'updated') + count(second, 'keptLocal')).toBe(0);
    expect(count(second, 'unchanged')).toBe(
      BACKUP_TABLES.reduce((n, t) => n + backup.data[t.key].length, 0),
    );
    expect((await exportBackup(target, deps)).data).toEqual(before.data);
  });

  it('yedekte olmayan yerel kayıtlar korunur', async () => {
    const { backup, target, deps } = await scenario();
    const repos = createRepositories(target, createTestDeps());
    const local = await repos.courses.create({
      name: 'Yerel', term: null, weeklyHours: 1, theoryHours: 1, practiceHours: 0,
      absenceLimitPercent: 30, semesterWeeks: 14, practiceAbsenceLimitPercent: null, passingGrade: 50, finalMinGrade: null,
    });
    await importBackup(target, backup, deps);
    expect((await repos.courses.list()).map((c) => c.name).sort()).toEqual(['Matematik', 'Yerel']);
    expect(await repos.courses.getById(local.id)).not.toBeNull();
  });

  it('yerel kayıt daha yeniyse korunur, yedek daha yeniyse üzerine yazılır', async () => {
    const { backup, target, deps } = await scenario();
    await importBackup(target, backup, deps);
    const math = backup.data.courses[0];

    // Yerel daha yeni: ad değişti, updatedAt ileri.
    await target.runAsync('UPDATE courses SET name = ?, updatedAt = ? WHERE id = ?', ['Yerel Ad', LATER, math.id]);
    const keep = await importBackup(target, backup, deps);
    expect(count(keep, 'updated')).toBe(0);
    expect(keep.courses.keptLocal).toBe(1);
    expect(keep.courses.unchanged).toBe(backup.data.courses.length - 1);
    expect((await target.getFirstAsync<{ name: string }>('SELECT name FROM courses WHERE id = ?', [math.id]))?.name).toBe('Yerel Ad');

    // Yedek daha yeni: aynı satır daha ileri bir zamanla gelir.
    const newer = cloneBackup(backup);
    newer.data.courses[0] = { ...math, name: 'Yedek Ad', updatedAt: '2027-01-01T00:00:00.000Z' };
    const over = await importBackup(target, newer, deps);
    expect(over.courses.updated).toBe(1);
    expect((await target.getFirstAsync<{ name: string }>('SELECT name FROM courses WHERE id = ?', [math.id]))?.name).toBe('Yedek Ad');
  });

  it('eşit updatedAt\'te yerel kalır', async () => {
    const { backup, target, deps } = await scenario();
    await importBackup(target, backup, deps);
    const same = cloneBackup(backup);
    same.data.courses[0] = { ...same.data.courses[0], name: 'Başka' }; // updatedAt aynı
    const r = await importBackup(target, same, deps);
    expect(r.courses.updated).toBe(0);
    expect(r.courses.keptLocal).toBe(0);
    expect(r.courses.unchanged).toBe(same.data.courses.length);
    expect((await target.getFirstAsync<{ name: string }>('SELECT name FROM courses WHERE id = ?', [same.data.courses[0].id]))?.name).toBe('Matematik');
  });

  it('yedekteki silme (deletedAt) yerel canlı kayda yayılır', async () => {
    const { backup, target, deps } = await scenario();
    await importBackup(target, backup, deps);
    const math = backup.data.courses[0];
    const deleted = cloneBackup(backup);
    deleted.data.courses[0] = { ...math, deletedAt: LATER, updatedAt: LATER };
    await importBackup(target, deleted, deps);
    const row = await target.getFirstAsync<{ deletedAt: string }>('SELECT deletedAt FROM courses WHERE id = ?', [math.id]);
    expect(row?.deletedAt).toBe(LATER);
  });

  it('settings: aynı anahtar farklı id ile varsa yerel id korunur, yeni olan değeri yazar', async () => {
    const { backup, target, deps } = await scenario();
    await target.runAsync(
      "INSERT INTO settings (id, createdAt, updatedAt, deletedAt, key, value) VALUES ('yerel-id', '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z', NULL, 'pomodoro.workMin', '50')",
      [],
    );
    const r = await importBackup(target, backup, deps);
    const rows = await target.getAllAsync<{ id: string; value: string }>("SELECT id, value FROM settings WHERE key = 'pomodoro.workMin'", []);
    expect(rows).toHaveLength(1);
    expect(rows[0].id).toBe('yerel-id');
    expect(rows[0].value).toBe('25'); // yedek daha yeni (seed zamanı > 2026-01-01T00:00)
    expect(r.settings.updated).toBe(1);
  });

  it('settings: yerel anahtar daha yeniyse yedek atlanır', async () => {
    const { backup, target, deps } = await scenario();
    await target.runAsync(
      "INSERT INTO settings (id, createdAt, updatedAt, deletedAt, key, value) VALUES ('yerel-id', '2026-01-01T00:00:00.000Z', ?, NULL, 'pomodoro.workMin', '50')",
      [LATER],
    );
    const r = await importBackup(target, backup, deps);
    const row = await target.getFirstAsync<{ value: string }>("SELECT value FROM settings WHERE key = 'pomodoro.workMin'", []);
    expect(row?.value).toBe('50');
    expect(r.settings.keptLocal).toBe(1);
  });

  it('silinmiş dersin altına eklenen canlı kayıt gizlenir (kaskad kuralı korunur)', async () => {
    const { backup, target, deps } = await scenario();
    await importBackup(target, backup, deps);
    const physics = backup.data.courses[1]; // silinmiş ders
    const extra = cloneBackup(backup);
    extra.data.gradeComponents.push({
      id: 'yeni-bilesen', createdAt: LATER, updatedAt: LATER, deletedAt: null,
      courseId: physics.id, name: 'Quiz', weight: 10, score: null, kind: 'regular',
    });
    await importBackup(target, extra, deps);
    const row = await target.getFirstAsync<{ deletedAt: string | null }>("SELECT deletedAt FROM grade_components WHERE id = 'yeni-bilesen'", []);
    expect(row?.deletedAt).toBe(NOW);
  });
});

describe('importBackup: otomatik yedek ve güvenlik', () => {
  it('mevcut veri doluysa import öncesi durumu otomatik yedekler (geçerli, geri okunabilir)', async () => {
    const { backup, deps } = await scenario();
    const target = await seededDb('b');
    const before = await exportBackup(target.db, deps);
    await importBackup(target.db, backup, deps);

    expect([...deps.store.files.keys()]).toEqual(['otomatik-yedek-2026-06-01T00-00-00-000Z.json']);
    const saved = parseBackup([...deps.store.files.values()][0], { supportedVersion: LATEST_SCHEMA_VERSION });
    expect(saved).toEqual({ ok: true, backup: before });
  });

  it('otomatik yedek yazılamazsa içe aktarma başlamaz; veri değişmez, budama yapılmaz', async () => {
    const { backup, deps } = await scenario();
    const target = await seededDb('b');
    const before = await exportBackup(target.db, deps);
    deps.store.failSave = new Error('disk dolu');

    await expect(importBackup(target.db, backup, deps)).rejects.toBeInstanceOf(AutoBackupError);
    await expect(importBackup(target.db, backup, deps)).rejects.toThrow(/disk dolu/);
    expect((await exportBackup(target.db, deps)).data).toEqual(before.data);
    expect(deps.store.pruned).toEqual([]);
  });

  it('ortada hata olursa tamamı geri alınır (ders eklemeleri dahil)', async () => {
    const { backup, target, deps } = await scenario();
    const failing: SqlExecutor = {
      execAsync: (s) => target.execAsync(s),
      getFirstAsync: (s, p) => target.getFirstAsync(s, p),
      getAllAsync: (s, p) => target.getAllAsync(s, p),
      runAsync: (s, p) =>
        s.startsWith('INSERT INTO absences') ? Promise.reject(new Error('yazma hatası')) : target.runAsync(s, p),
    };

    await expect(importBackup(failing, backup, deps)).rejects.toThrow('yazma hatası');
    for (const { table } of BACKUP_TABLES) {
      const row = await target.getFirstAsync<{ n: number }>(`SELECT COUNT(*) AS n FROM ${table}`, []);
      expect(row?.n).toBe(0);
    }
    expect(deps.store.pruned).toEqual([]);
  });

  it('şema sürümü uyuşmayan yedeği reddeder', async () => {
    const { backup, target, deps } = await scenario();
    await expect(importBackup(target, { ...backup, schemaVersion: 99 }, deps)).rejects.toThrow(/uyuşmuyor/);
  });

  it('budama hatası içe aktarmayı başarısız saymaz', async () => {
    const { backup, target } = await scenario();
    const store = new FakeStore();
    store.pruneAutoBackups = () => Promise.reject(new Error('silinemedi'));
    await expect(importBackup(target, backup, importDeps(store))).resolves.toBeDefined();
  });
});

describe('importBackup: "yedeğin haline döndür" (restore)', () => {
  const total = (b: BackupFile) => BACKUP_TABLES.reduce((n, t) => n + b.data[t.key].length, 0);
  const deleteLocally = (db: SqlExecutor, id: string) =>
    db.runAsync('UPDATE courses SET deletedAt = ?, updatedAt = ? WHERE id = ?', [LATER, LATER, id]);
  const courseRow = (db: SqlExecutor, id: string) =>
    db.getFirstAsync<{ deletedAt: string | null }>('SELECT deletedAt FROM courses WHERE id = ?', [id]);

  it('yerelde sonradan silinen ders: merge geri getirmez, restore getirir', async () => {
    const { backup, target, deps } = await scenario();
    await importBackup(target, backup, deps);
    const math = backup.data.courses[0];
    await deleteLocally(target, math.id);

    await importBackup(target, backup, deps, 'merge');
    expect((await courseRow(target, math.id))?.deletedAt).toBe(LATER);

    const r = await importBackup(target, backup, deps, 'restore');
    expect((await courseRow(target, math.id))?.deletedAt).toBeNull();
    expect(r.courses.updated).toBe(1);
  });

  it('yedekte olmayan yerel kayıtlar ve ayarlar gizlenir, satırlar fiziksel silinmez', async () => {
    const { backup, target, deps } = await scenario();
    await importBackup(target, backup, deps);
    const repos = createRepositories(target, createTestDeps());
    const local = await repos.courses.create({
      name: 'Yerel', term: null, weeklyHours: 1, theoryHours: 1, practiceHours: 0,
      absenceLimitPercent: 30, semesterWeeks: 14, practiceAbsenceLimitPercent: null, passingGrade: 50, finalMinGrade: null,
    });
    await repos.settings.set('yerel.ayar', '1');

    const r = await importBackup(target, backup, deps, 'restore');
    expect(r.courses.hidden).toBe(1);
    expect(r.settings.hidden).toBe(1);
    expect((await courseRow(target, local.id))?.deletedAt).toBe(NOW);
    expect((await repos.courses.list()).map((c) => c.name)).toEqual(['Matematik']);
    expect(await repos.settings.get('yerel.ayar')).toBeNull();
  });

  it('yedekteki silme yerel canlı kayda uygulanır (updatedAt yerelde daha yeni olsa da)', async () => {
    const { backup, target, deps } = await scenario();
    await importBackup(target, backup, deps);
    const math = backup.data.courses[0];
    const deleted = cloneBackup(backup);
    deleted.data.courses[0] = { ...math, deletedAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' };
    await target.runAsync('UPDATE courses SET updatedAt = ? WHERE id = ?', [LATER, math.id]);
    await importBackup(target, deleted, deps, 'restore');
    expect((await courseRow(target, math.id))?.deletedAt).toBe('2026-01-01T00:00:00.000Z');
  });

  it('idempotent: ikinci restore her şeyi unchanged sayar ve veriyi değiştirmez', async () => {
    const { backup, target, deps } = await scenario();
    await importBackup(target, backup, deps);
    await deleteLocally(target, backup.data.courses[0].id);
    await importBackup(target, backup, deps, 'restore');
    const before = await exportBackup(target, deps);

    const second = await importBackup(target, backup, deps, 'restore');
    expect(count(second, 'unchanged')).toBe(total(backup));
    expect(count(second, 'updated') + count(second, 'added') + count(second, 'hidden')).toBe(0);
    expect((await exportBackup(target, deps)).data).toEqual(before.data);
  });

  it('otomatik yedek restore modunda da alınır', async () => {
    const { backup, deps } = await scenario();
    const target = await seededDb('b');
    await importBackup(target.db, backup, deps, 'restore');
    expect([...deps.store.files.keys()]).toEqual(['otomatik-yedek-2026-06-01T00-00-00-000Z.json']);
  });

  it('hatada tamamı geri alınır (gizleme dahil)', async () => {
    const { backup, deps } = await scenario();
    const target = await seededDb('b');
    const before = await exportBackup(target.db, deps);
    const db = target.db;
    const failing: SqlExecutor = {
      execAsync: (q) => db.execAsync(q),
      getFirstAsync: (q, p) => db.getFirstAsync(q, p),
      getAllAsync: (q, p) => db.getAllAsync(q, p),
      runAsync: (q, p) =>
        q.startsWith('UPDATE absences SET deletedAt') ? Promise.reject(new Error('gizleme hatası')) : db.runAsync(q, p),
    };
    await expect(importBackup(failing, backup, deps, 'restore')).rejects.toThrow('gizleme hatası');
    expect((await exportBackup(db, deps)).data).toEqual(before.data);
  });

  it('kaskad korunur: silinmiş dersin altına gelen canlı kayıt gizlenir', async () => {
    const { backup, target, deps } = await scenario();
    const physics = backup.data.courses[1]; // yedekte silinmiş
    const extra = cloneBackup(backup);
    extra.data.gradeComponents.push({
      id: 'yeni-bilesen', createdAt: LATER, updatedAt: LATER, deletedAt: null,
      courseId: physics.id, name: 'Quiz', weight: 10, score: null, kind: 'regular',
    });
    await importBackup(target, extra, deps, 'restore');
    const row = await target.getFirstAsync<{ deletedAt: string | null }>("SELECT deletedAt FROM grade_components WHERE id = 'yeni-bilesen'", []);
    expect(row?.deletedAt).toBe(NOW);
  });
});
