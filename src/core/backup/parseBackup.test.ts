import { parseBackup } from './parseBackup';
import {
  MAX_BACKUP_CHARS,
  type BackupFile,
  type ParseBackupOptions,
  type ParseBackupResult,
} from './types';
import { makeFile } from './testFixtures';

const OPTS: ParseBackupOptions = { supportedVersion: 1 };
const parse = (value: unknown, opts = OPTS): ParseBackupResult => parseBackup(JSON.stringify(value), opts);
const errorOf = (r: ParseBackupResult) => (r.ok ? null : r.error);

/** Geçerli dosyayı kopyalayıp `mutate` ile bozar. */
function broken(mutate: (file: any) => void): ParseBackupResult {
  const file = JSON.parse(JSON.stringify(makeFile()));
  mutate(file);
  return parse(file);
}

describe('parseBackup: geçerli dosya', () => {
  it('serileştirilmiş dosyayı aynen geri verir (silinmişler, null ve ondalıklar dahil)', () => {
    const file = makeFile();
    const r = parseBackup(JSON.stringify(file, null, 2), OPTS);
    expect(r).toEqual({ ok: true, backup: file });
  });

  it('bilinmeyen alanları (satır ve üst düzey) atar', () => {
    const file: any = JSON.parse(JSON.stringify(makeFile()));
    file.extra = 1;
    file.data.courses[0].gelecekAlan = 'x';
    const r = parse(file);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.backup).toEqual(makeFile());
      expect('gelecekAlan' in r.backup.data.courses[0]).toBe(false);
    }
  });

  it('boş tablolar geçerlidir', () => {
    const empty = makeFile({ courses: [], gradeComponents: [], absences: [], focusSessions: [], settings: [] });
    expect(parse(empty)).toEqual({ ok: true, backup: empty });
  });

  it('silinmiş derse bağlı kayıt ve derssiz odak oturumu kabul edilir', () => {
    expect(parse(makeFile()).ok).toBe(true); // g2 → silinmiş c2; f2 → courseId null
  });

  it('yoklama tarihi takvim günü olabilir; geçersiz gün reddedilir', () => {
    expect(parse(makeFile()).ok).toBe(true); // a2: 2026-03-05
    expect(errorOf(broken((f) => (f.data.absences[1].date = '2026-02-30')))?.detail).toBe(
      'data.absences[1].date',
    );
  });
});

describe('parseBackup: dosya ve sürüm hataları', () => {
  it('çok büyük metni JSON çözmeden reddeder', () => {
    const r = parseBackup('x'.repeat(MAX_BACKUP_CHARS + 1), OPTS);
    expect(errorOf(r)?.code).toBe('too-large');
  });

  it('metin olmayan girdiyi reddeder', () => {
    expect(errorOf(parseBackup(42 as unknown as string, OPTS))?.code).toBe('invalid-format');
  });

  it.each(['', '{bozuk', 'undefined'])('geçersiz JSON %p', (text) => {
    expect(errorOf(parseBackup(text, OPTS))?.code).toBe('invalid-json');
  });

  it.each([[[]], ['"metin"'], [null], [7]])('JSON nesnesi olmayan kök %p', (value) => {
    expect(errorOf(parse(value))?.code).toBe('invalid-format');
  });

  it.each([undefined, 0, -1, 1.5, '1', null])('geçersiz schemaVersion %p', (version) => {
    const r = broken((f) => (f.schemaVersion = version));
    expect(errorOf(r)).toMatchObject({ code: 'invalid-format', detail: 'schemaVersion' });
  });

  it('gelecek sürümü reddeder ve iki sürümü mesajda belirtir', () => {
    const e = errorOf(broken((f) => (f.schemaVersion = 2)));
    expect(e?.code).toBe('future-version');
    expect(e?.message).toMatch(/şema 2.*şema 1/);
  });

  it('eski sürümü migrate eder, çıktı güncel sürümde olur', () => {
    const file: any = JSON.parse(JSON.stringify(makeFile()));
    file.schemaVersion = 1;
    const migrations = [{ from: 1, migrate: (raw: Record<string, unknown>) => ({ ...raw, appVersion: 'v2' }) }];
    const r = parse(file, { supportedVersion: 2, migrations });
    expect(r.ok && r.backup.schemaVersion).toBe(2);
    expect(r.ok && r.backup.appVersion).toBe('v2');
  });

  it('migrate adımı yoksa veya hata verirse migration-failed', () => {
    const file = makeFile();
    expect(errorOf(parse(file, { supportedVersion: 2, migrations: [] }))?.code).toBe('migration-failed');
    const boom = [{ from: 1, migrate: () => { throw new Error('bozuk'); } }];
    expect(errorOf(parse(file, { supportedVersion: 2, migrations: boom }))?.message).toMatch(/bozuk/);
  });

  it.each([
    ['exportedAt eksik', (f: BackupFile) => delete (f as any).exportedAt, 'exportedAt'],
    ['exportedAt biçimi', (f: BackupFile) => (f.exportedAt = '2026-01-01'), 'exportedAt'],
    ['appVersion sayı', (f: BackupFile) => ((f as any).appVersion = 1), 'appVersion'],
  ])('zarf: %s', (_name, mutate, detail) => {
    expect(errorOf(broken(mutate))).toMatchObject({ code: 'invalid-format', detail });
  });
});

describe('parseBackup: veri hataları', () => {
  it.each([
    ['data yok', (f: any) => delete f.data, 'data'],
    ['tablo dizi değil', (f: any) => (f.data.courses = {}), 'data.courses'],
    ['tablo eksik', (f: any) => delete f.data.settings, 'data.settings'],
    ['satır nesne değil', (f: any) => (f.data.absences[1] = 5), 'data.absences[1]'],
    ['boş ders adı', (f: any) => (f.data.courses[0].name = '  '), 'data.courses[0].name'],
    ['negatif saat', (f: any) => (f.data.courses[0].weeklyHours = -1), 'data.courses[0].weeklyHours'],
    ['yüzde > 100', (f: any) => (f.data.courses[1].absenceLimitPercent = 101), 'data.courses[1].absenceLimitPercent'],
    ['sayı yerine metin', (f: any) => (f.data.courses[0].passingGrade = '50'), 'data.courses[0].passingGrade'],
    ['NaN benzeri null', (f: any) => (f.data.courses[0].passingGrade = null), 'data.courses[0].passingGrade'],
    ['skor > 100', (f: any) => (f.data.gradeComponents[1].score = 101), 'data.gradeComponents[1].score'],
    ['ağırlık < 0', (f: any) => (f.data.gradeComponents[0].weight = -5), 'data.gradeComponents[0].weight'],
    ['updatedAt biçimi', (f: any) => (f.data.courses[0].updatedAt = '2026-01-01T00:00:00Z'), 'data.courses[0].updatedAt'],
    ['updatedAt eksik', (f: any) => delete f.data.courses[0].updatedAt, 'data.courses[0].updatedAt'],
    ['deletedAt metin', (f: any) => (f.data.courses[0].deletedAt = 'dün'), 'data.courses[0].deletedAt'],
    ['yoklama tipi', (f: any) => (f.data.absences[0].type = 'lab'), 'data.absences[0].type'],
    ['odak tipi', (f: any) => (f.data.focusSessions[0].type = 'nap'), 'data.focusSessions[0].type'],
    ['süre ondalık', (f: any) => (f.data.focusSessions[0].durationMin = 1.5), 'data.focusSessions[0].durationMin'],
    ['ayar değeri sayı', (f: any) => (f.data.settings[0].value = 25), 'data.settings[0].value'],
    ['boş id', (f: any) => (f.data.courses[0].id = ''), 'data.courses[0].id'],
  ])('%s', (_name, mutate, detail) => {
    const e = errorOf(broken(mutate));
    expect(e).toMatchObject({ code: 'invalid-data', detail });
    expect(e?.message).toContain(detail);
  });

  it.each([
    ['yinelenen ders id', (f: any) => (f.data.courses[1].id = 'c1'), 'data.courses[1].id'],
    ['yinelenen ayar anahtarı', (f: any) => (f.data.settings[1].key = 'pomodoro.workMin'), 'data.settings[1].key'],
  ])('%s', (_name, mutate, detail) => {
    expect(errorOf(broken(mutate))).toMatchObject({ code: 'invalid-data', detail });
  });

  it.each([
    ['bileşen', (f: any) => (f.data.gradeComponents[0].courseId = 'yok'), 'data.gradeComponents[0].courseId'],
    ['yoklama', (f: any) => (f.data.absences[1].courseId = 'yok'), 'data.absences[1].courseId'],
    ['odak oturumu', (f: any) => (f.data.focusSessions[0].courseId = 'yok'), 'data.focusSessions[0].courseId'],
  ])('var olmayan derse bağlı %s reddedilir', (_name, mutate, detail) => {
    expect(errorOf(broken(mutate))).toMatchObject({ code: 'invalid-data', detail });
  });
});
