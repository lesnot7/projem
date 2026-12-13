import { IDLE, type TimerSession, type TimerState } from './types';

const MS_PER_MIN = 60_000;

export const totalMs = (s: Pick<TimerSession, 'durationMin'>): number => s.durationMin * MS_PER_MIN;

/** Yeni oturumu başlatır: bitiş = şimdi + süre. */
export function startTimer(session: Omit<TimerSession, 'startedAtMs'>, nowMs: number): TimerState {
  return { status: 'running', ...session, startedAtMs: nowMs, endAtMs: nowMs + totalMs(session) };
}

/**
 * Kalan süre (ms), her zaman gerçek saatten: `endAtMs − şimdi`. Saat geri alınırsa kalan süre
 * oturum süresini aşamaz; bitiş geçmişse 0.
 */
export function remainingMs(state: TimerState, nowMs: number): number {
  if (state.status === 'idle') return 0;
  if (state.status === 'paused') return Math.max(0, state.remainingMs);
  return Math.min(totalMs(state), Math.max(0, state.endAtMs - nowMs));
}

/** Çalışan sayaç bitti mi? (Arka planda/kapalıyken dolmuş olabilir.) */
export function isFinished(state: TimerState, nowMs: number): boolean {
  return state.status === 'running' && nowMs >= state.endAtMs;
}

export function pauseTimer(state: TimerState, nowMs: number): TimerState {
  if (state.status !== 'running') return state;
  const { endAtMs: _end, status: _status, ...session } = state;
  return { status: 'paused', ...session, remainingMs: remainingMs(state, nowMs) };
}

/** Devam: bitiş = şimdi + kalan. */
export function resumeTimer(state: TimerState, nowMs: number): TimerState {
  if (state.status !== 'paused') return state;
  const { remainingMs: left, status: _status, ...session } = state;
  return { status: 'running', ...session, endAtMs: nowMs + left };
}

export function cancelTimer(): TimerState {
  return IDLE;
}

/**
 * Oturumun kayda geçecek tamamlanma anı: gerçek bitiş (`endAtMs`), açılış anı DEĞİL.
 * Gece başlayıp sabah açılan oturum yeni günün sayacına kaymaz.
 */
export function completionMs(state: TimerState): number | null {
  return state.status === 'running' ? state.endAtMs : null;
}

/** Kalan süreyi "dd:ss" yazar; saniye yukarı yuvarlanır (0:00 yalnızca bitince). */
export function formatClock(ms: number): string {
  const secs = Math.ceil(Math.max(0, ms) / 1000);
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
