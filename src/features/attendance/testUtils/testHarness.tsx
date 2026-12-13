import type { ReactNode } from 'react';

import { createRepositories } from '@/data/repositories';
import { createTestDb, createTestDeps } from '@/data/repositories/testUtils/testDb';
import { RepositoryProvider } from '@/features/shared/RepositoryProvider';

export const courseInput = {
  name: 'Matematik',
  term: null,
  weeklyHours: 4,
  theoryHours: 3,
  practiceHours: 1,
  absenceLimitPercent: 30,
  semesterWeeks: 14,
  practiceAbsenceLimitPercent: null as number | null,
  passingGrade: 50,
  finalMinGrade: null as number | null,
};

/** Bellek içi DB + repository'ler + Provider; teori 3 saat (limit 12), uygulama 1 saat (limit 4). */
export async function setupAttendanceHarness(patch: Partial<typeof courseInput> = {}) {
  const db = await createTestDb();
  const repos = createRepositories(db, createTestDeps());
  const course = await repos.courses.create({ ...courseInput, ...patch });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <RepositoryProvider repositories={repos}>{children}</RepositoryProvider>
  );
  const add = (hours: number, type: 'theory' | 'practice' = 'theory', date = '2026-03-05') =>
    repos.absences.create({ courseId: course.id, date, hours, type, note: null });
  return { repos, course, wrapper, add };
}
