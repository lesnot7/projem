export type Phase = 'work' | 'break';

/** Çalışan bir oturumun kimliği; durum makinesinin her hâlinde taşınır. */
export interface TimerSession {
  /** `focus_sessions` satırı. */
  sessionId: string;
  phase: Phase;
  durationMin: number;
  courseId: string | null;
  /** Epoch ms. */
  startedAtMs: number;
}

/**
 * Sayaç `setInterval` sayımına değil bitiş zaman damgasına dayanır:
 * çalışırken `endAtMs`, duraklatılmışken `remainingMs` saklanır.
 */
export type TimerState =
  | { status: 'idle' }
  | ({ status: 'running'; endAtMs: number } & TimerSession)
  | ({ status: 'paused'; remainingMs: number } & TimerSession);

export const IDLE: TimerState = { status: 'idle' };
