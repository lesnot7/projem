import { useCallback, useEffect, useState } from 'react';

import { useRepositories } from '@/features/shared/RepositoryProvider';

const WORK_KEY = 'pomodoro.workMin';
const BREAK_KEY = 'pomodoro.breakMin';
const DEFAULTS = { workMin: 25, breakMin: 5 };

const toMin = (text: string | null, fallback: number) => {
  const n = Number(text);
  return Number.isInteger(n) && n >= 1 && n <= 180 ? n : fallback;
};

/** Seçili çalışma/mola süreleri (dakika); `settings` tablosunda saklanır (tercih, yedekle taşınır). */
export function usePomodoroDurations() {
  const { settings } = useRepositories();
  const [durations, setDurations] = useState(DEFAULTS);

  useEffect(() => {
    let cancelled = false;
    Promise.all([settings.get(WORK_KEY), settings.get(BREAK_KEY)])
      .then(([w, b]) => {
        if (!cancelled) setDurations({ workMin: toMin(w, DEFAULTS.workMin), breakMin: toMin(b, DEFAULTS.breakMin) });
      })
      .catch(() => undefined); // okunamazsa varsayılan süreler
    return () => {
      cancelled = true;
    };
  }, [settings]);

  const save = useCallback(
    async (next: { workMin: number; breakMin: number }) => {
      setDurations(next);
      await settings.set(WORK_KEY, String(next.workMin));
      await settings.set(BREAK_KEY, String(next.breakMin));
    },
    [settings],
  );

  return { ...durations, save };
}
