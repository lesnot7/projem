import fs from 'fs';
import path from 'path';

import { BACKUP_MIGRATIONS, parseBackup, serializeBackup, type BackupData } from '@/core/backup';
import { LATEST_SCHEMA_VERSION } from '../../migrations';
import { createTestDb } from '../../repositories/testUtils/testDb';
import { exportBackup } from '../exportBackup';
import { importBackup } from '../importBackup';
import { BACKUP_TABLES } from '../tables';
import { importDeps, seededDb } from '../testUtils/backupTestKit';

/**
 * Altın dosyalar: her şema sürümünün gerçek dışa aktarma çıktısı, bir kez dondurulur ve
 * ASLA yeniden üretilmez/elle düzenlenmez. Hata düzeltmesi = yeni sürüm + migrate adımı.
 */
const DIR = path.resolve(__dirname, '../../../../fixtures/backups');
const fileFor = (version: number) => path.join(DIR, `v${version}.json`);
const versions = fs
  .readdirSync(DIR)
  .map((name) => /^v(\d+)\.json$/.exec(name)?.[1])
  .filter((v): v is string => v !== undefined)
  .map(Number)
  .sort((a, b) => a - b);
const range = Array.from({ length: LATEST_SCHEMA_VERSION }, (_, i) => i + 1);

// Yalnızca yeni şema sürümünde: GOLDEN_WRITE=1 npx jest golden (dosya varsa dokunmaz).
(process.env.GOLDEN_WRITE === '1' ? it : it.skip)('v{LATEST} altın dosyasını üretir', async () => {
  if (fs.existsSync(fileFor(LATEST_SCHEMA_VERSION))) return;
  const { db } = await seededDb('golden');
  fs.writeFileSync(fileFor(LATEST_SCHEMA_VERSION), serializeBackup(await exportBackup(db, importDeps())));
});

/** Sürüm başına sabit içerik beklentisi (tablo sırası: courses, gradeComponents, absences, focusSessions, settings). */
const EXPECTED: Record<number, { counts: number[]; kinds?: string[] }> = {
  1: { counts: [2, 2, 2, 2, 2] }, // v1'de kind yok; güncel sürüme taşınınca çıkarılır
  2: { counts: [2, 3, 2, 2, 2], kinds: ['regular', 'final', 'makeup'] },
  3: { counts: [2, 3, 2, 2, 2], kinds: ['regular', 'final', 'makeup'] },
};

describe('altın yedek dosyaları', () => {
  it.each(range)('v%i için altın dosya var (şema artınca yeni dosya zorunlu)', (version) => {
    expect(versions).toContain(version);
  });

  it('her eski sürüm için migrate adımı kayıtlı (eksik sürümler listelenir)', () => {
    const missing = range
      .filter((v) => v < LATEST_SCHEMA_VERSION)
      .filter((v) => !BACKUP_MIGRATIONS.some((m) => m.from === v));
    expect(missing).toEqual([]);
  });

  it('migrate adımları benzersiz ve yalnızca eski sürümlerden', () => {
    const froms = BACKUP_MIGRATIONS.map((m) => m.from);
    expect(new Set(froms).size).toBe(froms.length);
    froms.forEach((from) => {
      expect(from).toBeGreaterThanOrEqual(1);
      expect(from).toBeLessThan(LATEST_SCHEMA_VERSION);
    });
  });

  it('güncel sürüm dosyasındaki satır anahtarları BACKUP_TABLES sütunlarıyla birebir aynı', () => {
    const raw = JSON.parse(fs.readFileSync(fileFor(LATEST_SCHEMA_VERSION), 'utf8'));
    expect(raw.schemaVersion).toBe(LATEST_SCHEMA_VERSION);
    for (const { key, columns } of BACKUP_TABLES) {
      expect(raw.data[key].length).toBeGreaterThan(0);
      for (const row of raw.data[key]) {
        expect(Object.keys(row).sort()).toEqual([...columns].sort());
      }
    }
  });

  describe.each(versions.length ? versions : [LATEST_SCHEMA_VERSION])('v%i', (version) => {
    const text = () => fs.readFileSync(fileFor(version), 'utf8');
    const parse = () => {
      const r = parseBackup(text(), { supportedVersion: LATEST_SCHEMA_VERSION, migrations: BACKUP_MIGRATIONS });
      if (!r.ok) throw new Error(r.error.message);
      return r.backup;
    };

    it('ayrıştırılır ve güncel sürüme taşınır', () => {
      expect(parse().schemaVersion).toBe(LATEST_SCHEMA_VERSION);
    });

    it('içerik sabit beklentiyle eşleşir (alan sessizce düşmez)', () => {
      const d: BackupData = parse().data;
      const expected = EXPECTED[version];
      expect(expected).toBeDefined(); // yeni sürümün altın dosyası için beklenti tablosu zorunlu
      expect(BACKUP_TABLES.map(({ key }) => d[key].length)).toEqual(expected.counts);
      expect(d.gradeComponents.map((g) => g.kind)).toEqual(expected.kinds ?? ['regular', 'final']);
      expect(d.courses.map((c) => c.name)).toEqual(['Matematik', 'Fizik']);
      expect(d.courses[0]).toMatchObject({ term: '2026 Güz', weeklyHours: 4, finalMinGrade: null, deletedAt: null });
      expect(d.courses[1]).toMatchObject({ finalMinGrade: 40, passingGrade: 50 });
      expect(d.courses[1].deletedAt).not.toBeNull();
      // v1/v2 dosyaları taşınınca varsayılanları alır; v3'te dosyadaki değerler korunur.
      expect(d.courses[0]).toMatchObject({ semesterWeeks: 14, practiceAbsenceLimitPercent: null });
      expect(d.courses[1]).toMatchObject(
        version >= 3 ? { semesterWeeks: 16, practiceAbsenceLimitPercent: 20 } : { semesterWeeks: 14, practiceAbsenceLimitPercent: null },
      );
      expect(d.gradeComponents.find((g) => g.name === 'Final')).toMatchObject({ weight: 60, score: 72.5, kind: 'final' });
      expect(d.absences.find((a) => a.note === 'Rapor')).toMatchObject({ hours: 1, type: 'practice' });
      expect(d.focusSessions.some((f) => f.courseId === null)).toBe(true);
      expect(d.settings.find((s) => s.key === 'pomodoro.workMin')?.value).toBe('25');
      expect(d.settings.find((s) => s.key === 'old.key')?.deletedAt).not.toBeNull();
    });

    it('temiz kuruluma yüklenip yeniden dışa aktarılınca birebir aynı çıkar', async () => {
      const backup = parse();
      const target = await createTestDb();
      await importBackup(target, backup, importDeps());
      expect((await exportBackup(target, importDeps())).data).toEqual(backup.data);
    });
  });
});
