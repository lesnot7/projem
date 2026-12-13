import { createContext, useContext, type ReactNode } from 'react';

import type { Repositories } from '@/data/repositories';

const RepositoryContext = createContext<Repositories | null>(null);

/**
 * Repository'leri ağaca verir. Bağlantıyı kuran taraf (app/_layout veya test)
 * `repositories`'i hazır olarak geçer; böylece features katmanı DB açmayı bilmez.
 */
export function RepositoryProvider({
  repositories,
  children,
}: {
  repositories: Repositories;
  children: ReactNode;
}) {
  return <RepositoryContext.Provider value={repositories}>{children}</RepositoryContext.Provider>;
}

export function useRepositories(): Repositories {
  const repositories = useContext(RepositoryContext);
  if (!repositories) {
    throw new Error('useRepositories, <RepositoryProvider> içinde kullanılmalı.');
  }
  return repositories;
}
