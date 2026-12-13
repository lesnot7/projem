import { buildBackup, serializeBackup } from './buildBackup';
import { BACKUP_MIGRATIONS, migrateBackup } from './migrate';
import { parseBackup } from './parseBackup';
import { makeData, makeFile } from './testFixtures';

const addStep = (from: number, tag: string) => ({
  from,
  migrate: (raw: Record<string, unknown>) => ({ ...raw, trail: `${String(raw.trail ?? '')}${tag}` }),
});

describe('migrateBackup', () => {
  it('kayıtlı adım yokken (tek sürüm) aynı sürümde dosyayı değiştirmez', () => {
    expect(BACKUP_MIGRATIONS).toEqual([]);
    const raw = { schemaVersion: 1, a: 1 };
    expect(migrateBackup(raw, 1, 1)).toEqual({ ok: true, value: raw });
  });

  it('adımları sırayla uygular ve schemaVersion değerini artırır', () => {
    const steps = [addStep(2, 'B'), addStep(1, 'A'), addStep(3, 'C')]; // sırasız verilse de sürüm sırasıyla
    const r = migrateBackup({ schemaVersion: 1 }, 1, 4, steps);
    expect(r).toEqual({ ok: true, value: { schemaVersion: 4, trail: 'ABC' } });
  });

  it('ara sürümden başlar', () => {
    const r = migrateBackup({ schemaVersion: 2 }, 2, 3, [addStep(1, 'A'), addStep(2, 'B')]);
    expect(r).toEqual({ ok: true, value: { schemaVersion: 3, trail: 'B' } });
  });

  it('eksik adımı belirtir', () => {
    const r = migrateBackup({ schemaVersion: 1 }, 1, 3, [addStep(1, 'A')]);
    expect(r).toEqual({ ok: false, message: 'Sürüm 2 yedeği için dönüştürme adımı yok.' });
  });

  it('adım hata fırlatırsa nedenini mesaja koyar', () => {
    const boom = { from: 1, migrate: () => { throw new Error('alan yok'); } };
    const r = migrateBackup({ schemaVersion: 1 }, 1, 2, [boom]);
    expect(r).toEqual({ ok: false, message: 'Sürüm 1 yedeği dönüştürülemedi: alan yok' });
  });

  it('girdi nesnesini değiştirmez', () => {
    const raw = { schemaVersion: 1 };
    migrateBackup(raw, 1, 2, [addStep(1, 'A')]);
    expect(raw).toEqual({ schemaVersion: 1 });
  });
});

describe('buildBackup / serializeBackup', () => {
  const meta = { schemaVersion: 1, exportedAt: '2026-01-02T10:30:00.000Z', appVersion: '1.0.0' };

  it('veriyi ve üst bilgiyi birleştirir', () => {
    const data = makeData();
    expect(buildBackup(data, meta)).toEqual({ ...meta, data });
  });

  it('serileştirme → parseBackup gidiş-dönüşü veriyi birebir korur', () => {
    const file = buildBackup(makeData(), meta);
    const text = serializeBackup(file);
    expect(text).toContain('\n  "schemaVersion": 1'); // okunabilir girinti
    expect(parseBackup(text, { supportedVersion: 1 })).toEqual({ ok: true, backup: makeFile() });
  });
});
