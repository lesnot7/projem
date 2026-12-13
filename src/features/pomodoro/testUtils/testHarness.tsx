import type { ReactNode } from 'react';

import { createRepositories } from '@/data/repositories';
import { createTestDb, createTestDeps } from '@/data/repositories/testUtils/testDb';
import { RepositoryProvider } from '@/features/shared/RepositoryProvider';
import { NotifierProvider, type Notifier } from '../notifier';

export const T0 = Date.UTC(2026, 5, 1, 10, 0, 0);

/** Sahte saat + bellek içi DB + sahte bildirici. Saat `clock.t` ile ilerletilir. */
export async function setupPomodoroHarness(options: { permission?: boolean } = {}) {
  const db = await createTestDb();
  const repos = createRepositories(db, createTestDeps());
  const clock = { t: T0 };
  const nowMs = () => clock.t;
  const notifier: Notifier & { scheduled: [number, string][]; cancels: number } = {
    scheduled: [],
    cancels: 0,
    scheduleEnd(atMs, phase) {
      if (options.permission === false) return Promise.resolve(false); // izin reddi
      this.scheduled.push([atMs, phase]);
      return Promise.resolve(true);
    },
    cancelAll() {
      this.cancels += 1;
      return Promise.resolve();
    },
  };
  const wrapper = ({ children }: { children: ReactNode }) => (
    <RepositoryProvider repositories={repos}>
      <NotifierProvider notifier={notifier}>{children}</NotifierProvider>
    </RepositoryProvider>
  );
  return { repos, clock, nowMs, notifier, wrapper };
}
