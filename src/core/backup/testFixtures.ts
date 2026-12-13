import type { BackupData, BackupFile } from './types';

const T1 = '2026-01-01T00:00:00.000Z';
const T2 = '2026-01-02T10:30:00.000Z';

/** Test verisi: biri silinmiş iki ders, null alanlar, derssiz odak oturumu, silinmiş ayar. */
export function makeData(): BackupData {
  const base = { createdAt: T1, updatedAt: T2, deletedAt: null };
  return {
    courses: [
      {
        ...base, id: 'c1', name: 'Matematik', term: '2026 Güz', weeklyHours: 4, theoryHours: 3,
        practiceHours: 1, absenceLimitPercent: 30, semesterWeeks: 14, practiceAbsenceLimitPercent: null, passingGrade: 50, finalMinGrade: null,
      },
      {
        ...base, id: 'c2', deletedAt: T2, name: 'Fizik', term: null, weeklyHours: 2.5,
        theoryHours: 2.5, practiceHours: 0, absenceLimitPercent: 25, semesterWeeks: 14, practiceAbsenceLimitPercent: null, passingGrade: 60, finalMinGrade: 40,
      },
    ],
    gradeComponents: [
      { ...base, id: 'g1', courseId: 'c1', name: 'Vize', weight: 40, score: null, kind: 'regular' },
      { ...base, id: 'g2', courseId: 'c2', name: 'Final', weight: 60, score: 72.5, kind: 'final' },
    ],
    absences: [
      { ...base, id: 'a1', courseId: 'c1', date: T2, hours: 2, type: 'theory', note: null },
      { ...base, id: 'a2', courseId: 'c1', date: '2026-03-05', hours: 1, type: 'practice', note: 'Rapor' },
    ],
    focusSessions: [
      {
        ...base, id: 'f1', courseId: 'c1', startedAt: T1, plannedEndAt: T2, completedAt: T2,
        durationMin: 25, type: 'work',
      },
      {
        ...base, id: 'f2', courseId: null, startedAt: T1, plannedEndAt: T2, completedAt: null,
        durationMin: 5, type: 'break',
      },
    ],
    settings: [
      { ...base, id: 's1', key: 'pomodoro.workMin', value: '25' },
      { ...base, id: 's2', deletedAt: T2, key: 'old.key', value: 'x' },
    ],
  };
}

export function makeFile(data: BackupData = makeData()): BackupFile {
  return { schemaVersion: 1, exportedAt: T2, appVersion: '1.0.0', data };
}
