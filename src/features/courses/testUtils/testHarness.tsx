import type { ReactNode } from 'react';

import { createRepositories } from '@/data/repositories';
import { createTestDb, createTestDeps } from '@/data/repositories/testUtils/testDb';
import { RepositoryProvider } from '@/features/shared/RepositoryProvider';

export const newCourse = {
  name: 'Matematik',
  term: null,
  weeklyHours: 4,
  theoryHours: 3,
  practiceHours: 1,
  absenceLimitPercent: 30,
  semesterWeeks: 14,
  practiceAbsenceLimitPercent: null,
  passingGrade: 50,
  finalMinGrade: null,
};

/** Gerçek migration'lı bellek içi DB üzerinde repository'ler + Provider sarmalayıcısı. */
export async function setupHarness() {
  const db = await createTestDb();
  const repos = createRepositories(db, createTestDeps());
  const wrapper = ({ children }: { children: ReactNode }) => (
    <RepositoryProvider repositories={repos}>{children}</RepositoryProvider>
  );
  return { repos, wrapper };
}
