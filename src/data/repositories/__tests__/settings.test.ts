import type { Setting } from '../../../types/entities';
import { SqliteSettingsRepository } from '../sqliteSettingsRepository';
import { createTestDb, createTestDeps } from '../testUtils/testDb';

async function setup() {
  const db = await createTestDb();
  const deps = createTestDeps();
  const repo = new SqliteSettingsRepository(db, deps);
  const rows = () => db.getAllAsync<Setting>('SELECT * FROM settings ORDER BY key', []);
  return { repo, deps, rows };
}

describe('SqliteSettingsRepository', () => {
  it('get: olmayan anahtar için null döner', async () => {
    const { repo } = await setup();
    expect(await repo.get('pomodoro.workMin')).toBeNull();
  });

  it('set: ilk çağrıda ekler (id, createdAt, updatedAt dolu)', async () => {
    const { repo, rows } = await setup();
    await repo.set('pomodoro.workMin', '25');
    expect(await repo.get('pomodoro.workMin')).toBe('25');
    expect(await rows()).toEqual([
      {
        id: 'id-1',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
        deletedAt: null,
        key: 'pomodoro.workMin',
        value: '25',
      },
    ]);
  });

  it('set: ikinci çağrıda aynı satırı günceller; id ve createdAt korunur, updatedAt yenilenir', async () => {
    const { repo, deps, rows } = await setup();
    await repo.set('pomodoro.workMin', '25');
    deps.tick();
    await repo.set('pomodoro.workMin', '50');

    expect(await repo.get('pomodoro.workMin')).toBe('50');
    const all = await rows();
    expect(all).toHaveLength(1);
    expect(all[0]).toMatchObject({
      id: 'id-1',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:01:00.000Z',
    });
  });

  it('anahtarlar birbirinden bağımsızdır', async () => {
    const { repo } = await setup();
    await repo.set('a', '1');
    await repo.set('b', '2');
    expect(await repo.get('a')).toBe('1');
    expect(await repo.get('b')).toBe('2');
  });

  it('softDelete: satır silinmez, get null döner', async () => {
    const { repo, deps, rows } = await setup();
    await repo.set('a', '1');
    deps.tick();
    await repo.softDelete('a');

    expect(await repo.get('a')).toBeNull();
    const all = await rows();
    expect(all).toHaveLength(1);
    expect(all[0].deletedAt).toBe('2026-01-01T00:01:00.000Z');
  });

  it('softDelete: olmayan veya silinmiş anahtarda hata vermez, deletedAt değişmez', async () => {
    const { repo, deps, rows } = await setup();
    await expect(repo.softDelete('yok')).resolves.toBeUndefined();
    await repo.set('a', '1');
    await repo.softDelete('a');
    const first = (await rows())[0].deletedAt;
    deps.tick();
    await repo.softDelete('a');
    expect((await rows())[0].deletedAt).toBe(first);
  });

  it('set: silinmiş anahtarı canlandırır (UNIQUE çakışması olmaz), eski id korunur', async () => {
    const { repo, deps, rows } = await setup();
    await repo.set('a', '1');
    await repo.softDelete('a');
    deps.tick();
    await repo.set('a', '2');

    expect(await repo.get('a')).toBe('2');
    const all = await rows();
    expect(all).toHaveLength(1);
    expect(all[0]).toMatchObject({ id: 'id-1', deletedAt: null, value: '2' });
  });
});
