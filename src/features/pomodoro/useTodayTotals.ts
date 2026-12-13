import { useEffect, useState } from 'react';

import { localDayIso } from '@/core/attendance';
import { dailyTotals, type DailyTotals } from '@/core/pomodoro';
import { useRepositories } from '@/features/shared/RepositoryProvider';

const DAY_MS = 86_400_000;

/**
 * Bugünün (YEREL gün) tamamlanan çalışma sayısı ve dakikası. `version` değişince yeniden okunur.
 * Gün, `completedAt`'in yerel gününe göre belirlenir; başlangıcı birkaç gün geride kalan
 * (duraklatılıp sonra bitirilen) oturumlar da yakalansın diye geniş aralık okunur.
 */
export function useTodayTotals(version: number, nowMs: () => number): DailyTotals {
  const { focusSessions } = useRepositories();
  const [totals, setTotals] = useState<DailyTotals>({ count: 0, minutes: 0 });

  useEffect(() => {
    let cancelled = false;
    const now = nowMs();
    focusSessions
      .listByRange(new Date(now - 3 * DAY_MS).toISOString(), new Date(now + DAY_MS).toISOString())
      .then((list) => !cancelled && setTotals(dailyTotals(list, localDayIso(new Date(now)))))
      .catch(() => undefined); // sayaç yalnızca bilgi; hata ekranı bozmaz
    return () => {
      cancelled = true;
    };
  }, [focusSessions, version, nowMs]);

  return totals;
}
