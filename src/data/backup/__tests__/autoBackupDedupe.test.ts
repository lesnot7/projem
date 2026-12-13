import { exportBackup } from '../exportBackup';
import { importBackup } from '../importBackup';
import { FakeStore, importDeps, seededDb } from '../testUtils/backupTestKit';

/** Her çağrıda ilerleyen saat: dosya adları farklı çıkar (aynı ad sessizce ezmesin). */
function ticking(store: FakeStore) {
  let n = 0;
  return { ...importDeps(store), now: () => new Date(Date.UTC(2026, 5, 1, 0, 0, n++)).toISOString() };
}

describe('otomatik yedek: aynı içerik tekrar yazılmaz', () => {
  it('veri değişmeden art arda içe aktarma tek otomatik yedek bırakır', async () => {
    const { db } = await seededDb('dd');
    const store = new FakeStore();
    const deps = ticking(store);
    const backup = await exportBackup(db, deps);

    await importBackup(db, backup, deps);
    await importBackup(db, backup, deps);
    await importBackup(db, backup, deps);
    expect(store.files.size).toBe(1);
  });

  it('veri değişince yeni otomatik yedek yazılır', async () => {
    const { db } = await seededDb('dd');
    const store = new FakeStore();
    const deps = ticking(store);
    const backup = await exportBackup(db, deps);

    await importBackup(db, backup, deps);
    await db.runAsync("UPDATE courses SET name = 'Değişti', updatedAt = '2026-07-01T00:00:00.000Z' WHERE deletedAt IS NULL", []);
    await importBackup(db, backup, deps);
    expect(store.files.size).toBe(2);
  });

  it('en son yedek okunamıyor veya bozuksa yine yedek alınır', async () => {
    const { db } = await seededDb('dd');
    const store = new FakeStore();
    const deps = ticking(store);
    const backup = await exportBackup(db, deps);
    await importBackup(db, backup, deps);
    const [name] = [...store.files.keys()];
    store.files.set(name, '{bozuk');

    await importBackup(db, backup, deps);
    expect(store.files.size).toBe(2);
  });
});
