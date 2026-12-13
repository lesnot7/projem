import { parseBackup } from '@/core/backup';
import { LATEST_SCHEMA_VERSION } from '../../migrations';
import { createTestDb } from '../../repositories/testUtils/testDb';
import { createBackupService } from '../backupService';
import { AutoBackupError } from '../fileStore';
import { FakeStore, importDeps, seededDb } from '../testUtils/backupTestKit';

describe('createBackupService', () => {
  it('createExport: tarihli dosya adı ve geçerli JSON metni üretir', async () => {
    const { db } = await seededDb();
    const { fileName, text } = await createBackupService(db, importDeps()).createExport();

    expect(fileName).toBe('ogrenci-yedek-2026-06-01_00-00-00.json');
    const parsed = parseBackup(text, { supportedVersion: LATEST_SCHEMA_VERSION });
    expect(parsed.ok && parsed.backup.data.courses).toHaveLength(2);
  });

  it('createExport: utcOffsetMinutes verilirse dosya adı yerel saati yansıtır', async () => {
    const { db } = await seededDb();
    const deps = { ...importDeps(), utcOffsetMinutes: () => 180 };
    const { fileName } = await createBackupService(db, deps).createExport();
    expect(fileName).toBe('ogrenci-yedek-2026-06-01_03-00-00.json');
  });

  it('restoreFromText: dışa aktarılan metni temiz kuruluma geri yükler', async () => {
    const { db: source } = await seededDb();
    const { text } = await createBackupService(source, importDeps()).createExport();

    const target = await createTestDb();
    const outcome = await createBackupService(target, importDeps()).restoreFromText(text);
    expect(outcome.ok && outcome.result.courses.added).toBe(2);

    const again = await createBackupService(target, importDeps()).createExport();
    expect(JSON.parse(again.text).data).toEqual(JSON.parse(text).data);
  });

  it.each([
    ['bozuk JSON', '{bozuk', 'invalid-json'],
    ['JSON ama yedek değil', '[1,2]', 'invalid-format'],
    ['gelecek sürüm', JSON.stringify({ schemaVersion: LATEST_SCHEMA_VERSION + 1 }), 'future-version'],
  ])('%s: yazma yapmadan ok:false döner', async (_name, text, code) => {
    const { db } = await seededDb();
    const before = await createBackupService(db, importDeps()).createExport();
    const store = new FakeStore();

    const outcome = await createBackupService(db, importDeps(store)).restoreFromText(text);
    expect(outcome).toMatchObject({ ok: false, error: { code } });
    expect(store.files.size).toBe(0); // otomatik yedek bile alınmadı
    expect((await createBackupService(db, importDeps()).createExport()).text).toBe(before.text);
  });

  it('otomatik yedek yazılamazsa AutoBackupError fırlatır (veri değişmez)', async () => {
    const { db: source } = await seededDb('a');
    const { text } = await createBackupService(source, importDeps()).createExport();
    const { db: target } = await seededDb('b');
    const store = new FakeStore();
    store.failSave = new Error('disk dolu');

    await expect(createBackupService(target, importDeps(store)).restoreFromText(text)).rejects.toBeInstanceOf(
      AutoBackupError,
    );
  });
});
