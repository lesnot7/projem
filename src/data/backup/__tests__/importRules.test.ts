import { parseBackup, serializeBackup, type BackupFile } from '@/core/backup';
import { LATEST_SCHEMA_VERSION } from '../../migrations';
import { createRepositories } from '../../repositories';
import { createTestDb, createTestDeps } from '../../repositories/testUtils/testDb';
import { exportBackup } from '../exportBackup';
import { importBackup, type ImportMode } from '../importBackup';
import { cloneBackup, importDeps, seededDb } from '../testUtils/backupTestKit';

const roundtrip = (file: BackupFile) => {
  const r = parseBackup(serializeBackup(file), { supportedVersion: LATEST_SCHEMA_VERSION });
  if (!r.ok) throw new Error(r.error.message);
  return r.backup;
};

/**
 * Çoklu cihazdan gelmiş gibi: aktif derste iki `final`, biri aynı derste `makeup`;
 * ayrıca final'i olmayan bir derse bağlı yetim `makeup`. Repository kuralları bunları reddederdi.
 */
async function messyBackup() {
  const source = await seededDb('a');
  const backup = cloneBackup(await exportBackup(source.db, importDeps()));
  const math = backup.data.courses.find((c) => c.deletedAt === null)!;
  const vize = backup.data.gradeComponents.find((g) => g.courseId === math.id)!;
  const row = (id: string, kind: 'final' | 'makeup', updatedAt: string) => ({
    ...vize, id, name: id, kind, weight: kind === 'makeup' ? 0 : 60, score: 50, updatedAt,
  });
  backup.data.gradeComponents.push(
    row('dup-final-1', 'final', '2026-02-01T00:00:00.000Z'),
    row('dup-final-2', 'final', '2026-03-01T00:00:00.000Z'),
    row('orphan-makeup', 'makeup', '2026-03-01T00:00:00.000Z'),
  );
  return { backup: roundtrip(backup), math };
}

describe.each<ImportMode>(['merge', 'restore'])('importBackup (%s): bileşen kuralları uygulanmaz', (mode) => {
  it('yinelenen final ve yetim makeup hatasız içe aktarılır, satırlar aynen kalır', async () => {
    const { backup, math } = await messyBackup();
    const target = await createTestDb();
    await expect(importBackup(target, backup, importDeps(), mode)).resolves.toBeDefined();

    const repos = createRepositories(target, createTestDeps());
    const ids = (await repos.gradeComponents.listByCourse(math.id)).map((c) => c.id);
    expect(ids).toEqual(expect.arrayContaining(['dup-final-1', 'dup-final-2', 'orphan-makeup']));
    expect((await exportBackup(target, importDeps())).data.gradeComponents).toEqual(
      backup.data.gradeComponents,
    );
  });

  it('içe aktarmadan sonra repository kuralları yine geçerli: üçüncü final reddedilir, regular eklenir', async () => {
    const { backup, math } = await messyBackup();
    const target = await createTestDb();
    await importBackup(target, backup, importDeps(), mode);
    const repos = createRepositories(target, createTestDeps());
    const input = { courseId: math.id, name: 'X', weight: 10, score: null };

    await expect(repos.gradeComponents.create({ ...input, kind: 'final' })).rejects.toMatchObject({
      code: 'DUPLICATE_FINAL',
    });
    await expect(repos.gradeComponents.create(input)).resolves.toMatchObject({ kind: 'regular' });
  });
});
