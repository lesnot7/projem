import { localDayIso } from '../attendance/dates';
import type { Phase } from './types';

export interface FinishedSession {
  type: Phase;
  /** UTC ISO-8601; `null` = bitmemiş (sayılmaz). */
  completedAt: string | null;
  durationMin: number;
}

export interface DailyTotals {
  count: number;
  minutes: number;
}

/**
 * Yerel `day` ("YYYY-MM-DD") gününde TAMAMLANAN çalışma oturumları. Gün, `completedAt`'in yerel
 * takvim günüdür (UTC günü değil); mola ve bitmemiş oturumlar sayılmaz.
 */
export function dailyTotals(sessions: readonly FinishedSession[], day: string): DailyTotals {
  let count = 0;
  let minutes = 0;
  for (const s of sessions) {
    if (s.type !== 'work' || s.completedAt === null) continue;
    const done = new Date(s.completedAt);
    if (Number.isNaN(done.getTime()) || localDayIso(done) !== day) continue;
    count += 1;
    minutes += s.durationMin;
  }
  return { count, minutes };
}
