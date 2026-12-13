import { createContext, useContext, type ReactNode } from 'react';

import type { BackupService } from '@/data/backup';
import type { BackupIO } from './backupIO';

interface BackupContextValue {
  service: BackupService;
  io: BackupIO;
}

const BackupContext = createContext<BackupContextValue | null>(null);

/** Bağlantıyı ve platform adaptörlerini kuran taraf (app/_layout veya test) hazır verir. */
export function BackupProvider({
  service,
  io,
  children,
}: BackupContextValue & { children: ReactNode }) {
  return <BackupContext.Provider value={{ service, io }}>{children}</BackupContext.Provider>;
}

export function useBackupContext(): BackupContextValue {
  const value = useContext(BackupContext);
  if (!value) throw new Error('useBackup, <BackupProvider> içinde kullanılmalı.');
  return value;
}
