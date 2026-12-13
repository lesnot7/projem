import { createTestDb } from '../../repositories/testUtils/testDb';
import { createBackupService } from '../backupService';
import { readLastExportedAt, writeLastExportedAt } from '../lastExported';
import { importDeps, seededDb } from '../testUtils/backupTestKit';

describe('lastExported (meta)', () => {
  it('hiç yazılmadıysa null döner', async () => {
    expect(await readLastExportedAt(await createTestDb())).toBeNull();
  });

  it('yazılanı okur; yeniden yazınca sonuncusu kalır', async () => {
    const db = await createTestDb();
    await writeLastExportedAt(db, '2026-06-01T10:00:00.000Z');
    await writeLastExportedAt(db, '2026-06-02T10:00:00.000Z');
    expect(await readLastExportedAt(db)).toBe('2026-06-02T10:00:00.000Z');
  });

  it('şema sürümünü etkilemez', async () => {
    const db = await createTestDb();
    const before = await db.getFirstAsync('SELECT value FROM meta WHERE key = ?', ['schemaVersion']);
    await writeLastExportedAt(db, '2026-06-01T10:00:00.000Z');
    expect(await db.getFirstAsync('SELECT value FROM meta WHERE key = ?', ['schemaVersion'])).toEqual(before);
  });
});

describe('BackupService: son yedek bilgisi', () => {
  it('markExported şimdiki zamanı yazar; createExport yazmaz', async () => {
    const { db } = await seededDb();
    const service = createBackupService(db, importDeps());
    expect(await service.getLastExportedAt()).toBeNull();

    await service.createExport();
    expect(await service.getLastExportedAt()).toBeNull(); // paylaşım bitmeden sayılmaz

    await service.markExported();
    expect(await service.getLastExportedAt()).toBe('2026-06-01T00:00:00.000Z');
  });

  it('yedek dosyasına girmez ve başka cihaza yüklenince taşınmaz', async () => {
    const { db: source } = await seededDb();
    const sourceService = createBackupService(source, importDeps());
    await sourceService.markExported();
    const { text } = await sourceService.createExport();
    expect(text).not.toContain('lastExportedAt');

    const target = await createTestDb();
    const targetService = createBackupService(target, importDeps());
    await targetService.restoreFromText(text, 'restore');
    expect(await targetService.getLastExportedAt()).toBeNull();
  });

  it.each(['merge', 'restore'] as const)('%s geri yüklemesi değeri değiştirmez', async (mode) => {
    const { db: source } = await seededDb('a');
    const { text } = await createBackupService(source, importDeps()).createExport();

    const { db } = await seededDb('b');
    const service = createBackupService(db, importDeps());
    await service.markExported();
    await service.restoreFromText(text, mode);
    expect(await service.getLastExportedAt()).toBe('2026-06-01T00:00:00.000Z');
  });
});
