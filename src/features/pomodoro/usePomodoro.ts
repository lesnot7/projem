import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import {
  IDLE,
  cancelTimer,
  completionMs,
  isFinished,
  parseTimer,
  pauseTimer,
  remainingMs,
  resumeTimer,
  serializeTimer,
  startTimer,
  type Phase,
  type TimerState,
} from '@/core/pomodoro';
import { errorMessage } from '@/core/errors/errorMessage';
import { useRepositories } from '@/features/shared/RepositoryProvider';
import { useNotifier } from './notifier';

const ACTIVE_KEY = 'pomodoro.active';
const iso = (ms: number) => new Date(ms).toISOString();
const noop = () => undefined; // sabit kimlik: efekt bağımlılıkları her çizimde değişmesin

/**
 * Pomodoro sayacı. Doğruluk `endAtMs` zaman damgasındadır; saniyelik tik yalnızca gösterimi
 * tazeler. Uygulama arka plandayken/kapalıyken süre dolduysa açılışta (veya öne gelince)
 * oturum GERÇEK bitiş anıyla (`completedAt = endAt`) tamamlanır. Bildirim izni yoksa sayaç
 * yine çalışır (zamanlama sessizce atlanır). `nowMs` ve `onChanged` kimliği sabit olmalı
 * (modül sabiti veya `useCallback`); `onChanged` oturum sayısı değişince çağrılır.
 */
export function usePomodoro(nowMs: () => number = Date.now, onChanged: () => void = noop) {
  const { focusSessions, meta } = useRepositories();
  const notifier = useNotifier();
  const [state, setState] = useState<TimerState>(IDLE);
  const [now, setNow] = useState(() => nowMs());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [finished, setFinished] = useState<Phase | null>(null);
  const stateRef = useRef<TimerState>(IDLE);
  const busy = useRef(false);

  const apply = useCallback(
    async (next: TimerState) => {
      stateRef.current = next;
      setState(next);
      if (next.status === 'idle') await meta.clear(ACTIVE_KEY);
      else await meta.set(ACTIVE_KEY, serializeTimer(next));
    },
    [meta],
  );

  /** Süresi dolmuş çalışan oturumu gerçek bitiş anıyla kapatır. */
  const settle = useCallback(async () => {
    const cur = stateRef.current;
    const at = nowMs();
    if (!isFinished(cur, at) || cur.status !== 'running') return;
    const doneAt = completionMs(cur) ?? at;
    stateRef.current = IDLE; // çift tamamlamayı engelle
    try {
      // Yedek geri yüklemesi satırı gizlemiş olabilir; tamamlama başarısızsa sayaç yine de kapanır.
      await focusSessions.update(cur.sessionId, { completedAt: iso(doneAt) }).catch(() => undefined);
      await apply(IDLE);
      setFinished(cur.phase);
      onChanged();
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [apply, focusSessions, nowMs, onChanged]);

  useEffect(() => {
    let cancelled = false;
    meta
      .get(ACTIVE_KEY)
      .then(async (text) => {
        if (cancelled) return;
        const loaded = parseTimer(text);
        stateRef.current = loaded;
        setState(loaded);
        setNow(nowMs());
        await settle();
      })
      .catch((e: unknown) => !cancelled && setError(errorMessage(e)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [meta, nowMs, settle]);

  // Görünen süreyi tazele (doğruluk zaman damgasında; tik kaçsa da kayma olmaz).
  useEffect(() => {
    if (state.status !== 'running') return;
    const id = setInterval(() => {
      setNow(nowMs());
      void settle();
    }, 1000);
    return () => clearInterval(id);
  }, [state.status, nowMs, settle]);

  // Arka plandan dönünce gerçek saatten yeniden hesapla.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') return;
      setNow(nowMs());
      void settle();
    });
    return () => sub.remove();
  }, [nowMs, settle]);

  const run = useCallback(async (action: () => Promise<void>) => {
    if (busy.current) return;
    busy.current = true;
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      busy.current = false;
    }
  }, []);

  const start = useCallback(
    (phase: Phase, durationMin: number, courseId: string | null) =>
      run(async () => {
        if (stateRef.current.status !== 'idle') return;
        const t = nowMs();
        const row = await focusSessions.create({
          courseId,
          startedAt: iso(t),
          plannedEndAt: iso(t + durationMin * 60_000),
          completedAt: null,
          durationMin,
          type: phase,
        });
        const next = startTimer({ sessionId: row.id, phase, durationMin, courseId }, t);
        await apply(next);
        setFinished(null);
        setNow(t);
        if (next.status === 'running') void notifier.scheduleEnd(next.endAtMs, phase);
      }),
    [run, nowMs, focusSessions, apply, notifier],
  );

  const pause = useCallback(
    () =>
      run(async () => {
        const t = nowMs();
        setNow(t);
        await apply(pauseTimer(stateRef.current, t));
        await notifier.cancelAll();
      }),
    [run, nowMs, apply, notifier],
  );

  const resume = useCallback(
    () =>
      run(async () => {
        const t = nowMs();
        const next = resumeTimer(stateRef.current, t);
        await apply(next);
        setNow(t);
        if (next.status === 'running') void notifier.scheduleEnd(next.endAtMs, next.phase);
      }),
    [run, nowMs, apply, notifier],
  );

  /** İptal: oturum satırı soft-delete edilir (istatistiği bozmaz). */
  const cancel = useCallback(
    () =>
      run(async () => {
        const cur = stateRef.current;
        if (cur.status === 'idle') return;
        await focusSessions.softDelete(cur.sessionId);
        await apply(cancelTimer());
        await notifier.cancelAll();
        onChanged();
      }),
    [run, focusSessions, apply, notifier, onChanged],
  );

  return { state, remaining: remainingMs(state, now), loading, error, finished, start, pause, resume, cancel };
}
