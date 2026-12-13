import { IDLE, type Phase, type TimerSession, type TimerState } from './types';

const isPhase = (v: unknown): v is Phase => v === 'work' || v === 'break';
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Durumu `meta` tablosuna yazılacak JSON metne çevirir (idle yazılmaz; anahtar silinir). */
export function serializeTimer(state: TimerState): string {
  return JSON.stringify(state);
}

function readSession(o: Record<string, unknown>): TimerSession | null {
  const { sessionId, phase, durationMin, courseId, startedAtMs } = o;
  if (typeof sessionId !== 'string' || sessionId === '') return null;
  if (!isPhase(phase) || !isNum(durationMin) || durationMin <= 0 || !isNum(startedAtMs)) return null;
  if (courseId !== null && typeof courseId !== 'string') return null;
  return { sessionId, phase, durationMin, courseId, startedAtMs };
}

/** Bozuk, eksik veya tanınmayan metin güvenle `idle` olur (uygulama kilitlenmez). */
export function parseTimer(text: string | null): TimerState {
  if (text === null) return IDLE;
  try {
    const o: unknown = JSON.parse(text);
    if (typeof o !== 'object' || o === null || Array.isArray(o)) return IDLE;
    const rec = o as Record<string, unknown>;
    const session = readSession(rec);
    if (!session) return IDLE;
    if (rec.status === 'running' && isNum(rec.endAtMs)) return { status: 'running', ...session, endAtMs: rec.endAtMs };
    if (rec.status === 'paused' && isNum(rec.remainingMs) && rec.remainingMs >= 0) {
      return { status: 'paused', ...session, remainingMs: rec.remainingMs };
    }
    return IDLE;
  } catch {
    return IDLE;
  }
}
