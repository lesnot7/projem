import { buildBackup, serializeBackup } from './buildBackup';
import { BACKUP_MIGRATIONS, migrateBackup } from './migrate';
import { parseBackup } from './parseBackup';
import { makeData, makeFile } from './testFixtures';

const addStep = (from: number, tag: string) => ({
  from,
  migrate: (raw: Record<string, unknown>) => ({ ...raw, trail: `${String(raw.trail ?? '')}${tag}` }),
});

describe('migrateBackup', () => {
  it('aynı sürümde dosyayı değiştirmez; kayıtlı adımlar v1→v2 ve v2→v3 içindir', () => {
    expect(BACKUP_MIGRATIONS.map((m) => m.from)).toEqual([1, 2]);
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

describe('BACKUP_MIGRATIONS: v1 → v2 (kind)', () => {
  const v1 = (rows: unknown[]) => ({ schemaVersion: 1, data: { courses: [], gradeComponents: rows } });
  const run = (raw: Record<string, unknown>) => migrateBackup(raw, 1, 2);

  it('Final adlı bileşene final, diğerlerine regular ekler; diğer alanları korur', () => {
    const r = run(v1([{ id: 'a', name: 'Vize' }, { id: 'b', name: ' FİNAL ' }, { id: 'c', name: 'Final Sınavı' }]));
    expect(r).toEqual({
      ok: true,
      value: {
        schemaVersion: 2,
        data: {
          courses: [],
          gradeComponents: [
            { id: 'a', name: 'Vize', kind: 'regular' },
            { id: 'b', name: ' FİNAL ', kind: 'final' },
            { id: 'c', name: 'Final Sınavı', kind: 'regular' },
          ],
        },
      },
    });
  });

  it('girdi nesnesini değiştirmez', () => {
    const raw = v1([{ id: 'a', name: 'Final' }]);
    const copy = JSON.parse(JSON.stringify(raw));
    run(raw);
    expect(raw).toEqual(copy);
  });

  it('bozuk biçime dokunmaz (satır doğrulaması reddeder), fırlatmaz', () => {
    expect(run({ schemaVersion: 1 })).toEqual({ ok: true, value: { schemaVersion: 2 } });
    expect(run({ schemaVersion: 1, data: { gradeComponents: 'x' } })).toEqual({
      ok: true, value: { schemaVersion: 2, data: { gradeComponents: 'x' } },
    });
    const r = run(v1([null, 5, [], { name: 7 }]));
    expect(r.ok && (r.value.data as { gradeComponents: unknown[] }).gradeComponents).toEqual([null, 5, [], { name: 7, kind: 'regular' }]);
  });
});

describe('v2 → v3 yedek adımı', () => {
  const step = BACKUP_MIGRATIONS.find((m) => m.from === 2)!;

  it('derslere semesterWeeks 14 ve practiceAbsenceLimitPercent null ekler; var olanı ezmez', () => {
    const raw = { schemaVersion: 2, data: { courses: [{ id: 'a' }, { id: 'b', semesterWeeks: 7 }], other: [1] } };
    const out = step.migrate(raw) as typeof raw;
    expect(out.data.courses).toEqual([
      { id: 'a', semesterWeeks: 14, practiceAbsenceLimitPercent: null },
      { id: 'b', semesterWeeks: 7, practiceAbsenceLimitPercent: null },
    ]);
    expect(out.data.other).toEqual([1]);
  });

  it('bozuk biçime dokunmaz (satır doğrulaması reddeder)', () => {
    expect(step.migrate({ schemaVersion: 2, data: 5 })).toEqual({ schemaVersion: 2, data: 5 });
  });
});
