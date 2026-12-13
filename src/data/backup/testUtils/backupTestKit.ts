import type { BackupFile } from '@/core/backup';
import { createRepositories } from '../../repositories';
import { createTestDb, createTestDeps } from '../../repositories/testUtils/testDb';
import type { BackupFileStore } from '../fileStore';
import type { ImportDeps } from '../importBackup';

export const NOW = '2026-06-01T00:00:00.000Z';

export class FakeStore implements BackupFileStore {
  files = new Map<string, string>();
  pruned: number[] = [];
  failSave: Error | null = null;

  async saveAutoBackup(fileName: string, text: string): Promise<void> {
    if (this.failSave) throw this.failSave;
    this.files.set(fileName, text);
  }

  async listAutoBackups() {
    return [...this.files.entries()]
      .map(([fileName, text]) => ({ fileName, sizeBytes: text.length }))
      .sort((a, b) => b.fileName.localeCompare(a.fileName));
  }

  async readAutoBackup(fileName: string): Promise<string> {
    const text = this.files.get(fileName);
    if (text === undefined) throw new Error('yok');
    return text;
  }

  async pruneAutoBackups(keep: number): Promise<void> {
    this.pruned.push(keep);
  }
}

export function importDeps(store = new FakeStore()): ImportDeps & { store: FakeStore } {
  return { now: () => NOW, appVersion: '1.0.0', store };
}

const course = {
  name: 'Matematik', term: '2026 Güz', weeklyHours: 4, theoryHours: 3, practiceHours: 1,
  absenceLimitPercent: 30, semesterWeeks: 14, practiceAbsenceLimitPercent: null, passingGrade: 50, finalMinGrade: null,
};

/**
 * Gerçekçi veri: 2 ders (biri soft-delete + kaskad), bileşen, yoklama, odak (biri derssiz),
 * ayarlar (biri silinmiş). Repository'ler üzerinden kurulur.
 */
export async function seededDb(prefix = 'id') {
  const db = await createTestDb();
  const deps = createTestDeps();
  const newId = deps.newId;
  deps.newId = () => `${prefix}-${newId()}`;
  const repos = createRepositories(db, deps);

  const math = await repos.courses.create(course);
  const physics = await repos.courses.create({ ...course, name: 'Fizik', term: null, finalMinGrade: 40, semesterWeeks: 16, practiceAbsenceLimitPercent: 20 });
  deps.tick();
  await repos.gradeComponents.create({ courseId: math.id, name: 'Vize', weight: 40, score: null });
  await repos.gradeComponents.create({ courseId: physics.id, name: 'Final', weight: 60, score: 72.5, kind: 'final' });
  await repos.gradeComponents.create({ courseId: physics.id, name: 'Bütünleme', weight: 0, score: 80, kind: 'makeup' });
  await repos.absences.create({ courseId: math.id, date: '2026-03-05T08:00:00.000Z', hours: 2, type: 'theory', note: null });
  await repos.absences.create({ courseId: physics.id, date: '2026-03-06T08:00:00.000Z', hours: 1, type: 'practice', note: 'Rapor' });
  await repos.focusSessions.create({
    courseId: math.id, startedAt: '2026-04-01T09:00:00.000Z', plannedEndAt: '2026-04-01T09:25:00.000Z',
    completedAt: '2026-04-01T09:25:00.000Z', durationMin: 25, type: 'work',
  });
  await repos.focusSessions.create({
    courseId: null, startedAt: '2026-04-01T10:00:00.000Z', plannedEndAt: '2026-04-01T10:05:00.000Z',
    completedAt: null, durationMin: 5, type: 'break',
  });
  await repos.settings.set('pomodoro.workMin', '25');
  await repos.settings.set('old.key', 'x');
  deps.tick();
  await repos.courses.softDelete(physics.id); // kaskad: bileşen, yoklama
  await repos.settings.softDelete('old.key');
  return { db, deps, repos, math, physics };
}

/** Yedek dosyasının derin kopyası (test içinde değiştirmek için). */
export const cloneBackup = (file: BackupFile): BackupFile => JSON.parse(JSON.stringify(file));
