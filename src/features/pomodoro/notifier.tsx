import { createContext, useContext, type ReactNode } from 'react';

import type { Phase } from '@/core/pomodoro';

/**
 * Bitiş bildirimi. Gerçek uygulama `expoNotifier.ts`'tedir; testler ve izin yokken no-op.
 * Hiçbir yöntem fırlatmaz: bildirim başarısız olsa da sayaç çalışmaya devam eder.
 */
export interface Notifier {
  /** Bitiş anı için yerel bildirim kurar (öncekileri iptal eder). İzin yok/hata → false. */
  scheduleEnd(atMs: number, phase: Phase): Promise<boolean>;
  cancelAll(): Promise<void>;
}

export const noopNotifier: Notifier = {
  scheduleEnd: () => Promise.resolve(false),
  cancelAll: () => Promise.resolve(),
};

const NotifierContext = createContext<Notifier>(noopNotifier);

export function NotifierProvider({ notifier, children }: { notifier: Notifier; children: ReactNode }) {
  return <NotifierContext.Provider value={notifier}>{children}</NotifierContext.Provider>;
}

export function useNotifier(): Notifier {
  return useContext(NotifierContext);
}
