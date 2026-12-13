import { createRepositories } from '..';
import { exportBackup } from '../../backup/exportBackup';
import { importDeps } from '../../backup/testUtils/backupTestKit';
import { createTestDb, createTestDeps } from '../testUtils/testDb';

describe('MetaRepository', () => {
  it('yazar, okur, üzerine yazar; yoksa null', async () => {
    const { meta } = createRepositories(await createTestDb(), createTestDeps());
    expect(await meta.get('pomodoro.active')).toBeNull();
    await meta.set('pomodoro.active', '{"a":1}');
    expect(await meta.get('pomodoro.active')).toBe('{"a":1}');
    await meta.set('pomodoro.active', '{"a":2}');
    expect(await meta.get('pomodoro.active')).toBe('{"a":2}');
  });

  it('clear değeri temizler (null döner) ve tekrar yazılabilir', async () => {
    const { meta } = createRepositories(await createTestDb(), createTestDeps());
    await meta.set('k', 'v');
    await meta.clear('k');
    expect(await meta.get('k')).toBeNull();
    await meta.set('k', 'w');
    expect(await meta.get('k')).toBe('w');
  });

  it('yedeğe girmez', async () => {
    const db = await createTestDb();
    await createRepositories(db, createTestDeps()).meta.set('pomodoro.active', 'gizli');
    const text = JSON.stringify(await exportBackup(db, importDeps()));
    expect(text).not.toContain('pomodoro.active');
    expect(text).not.toContain('gizli');
  });
});
