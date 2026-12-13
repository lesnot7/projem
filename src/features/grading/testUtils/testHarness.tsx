import type { ReactNode } from 'react';

import { createRepositories } from '@/data/repositories';
import { createTestDb, createTestDeps } from '@/data/repositories/testUtils/testDb';
import { RepositoryProvider } from '@/features/shared/RepositoryProvider';

export const course60 = {
  name: 'Veri Yapıları',
  term: null,
  weeklyHours: 4,
  theoryHours: 3,
  practiceHours: 1,
  absenceLimitPercent: 30,
  semesterWeeks: 14,
  practiceAbsenceLimitPercent: null,
  passingGrade: 60,
  finalMinGrade: 50,
};

/** Bellek içi DB + repository'ler + Provider; "Veri Yapıları" dersi hazır gelir. */
export async function setupGradingHarness() {
  const db = await createTestDb();
  const repos = createRepositories(db, createTestDeps());
  const course = await repos.courses.create(course60);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <RepositoryProvider repositories={repos}>{children}</RepositoryProvider>
  );
  const add = (name: string, kind: 'regular' | 'final' | 'makeup', weight: number, score: number | null) =>
    repos.gradeComponents.create({ courseId: course.id, name, kind, weight, score });
  return { repos, course, wrapper, add };
}
