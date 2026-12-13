import { useCallback, useEffect, useState } from 'react';

import { errorMessage } from '@/core/errors/errorMessage';
import { useRepositories } from '@/features/shared/RepositoryProvider';
import type { Course } from '@/types/entities';

/** Tek ders: ilk yükleme, bulunamadı ve yenileme (düzenlemeden dönünce). */
export function useCourse(id: string) {
  const { courses: repo } = useRepositories();
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // İlk yükleme.
  useEffect(() => {
    let cancelled = false;
    repo
      .getById(id)
      .then((row) => {
        if (cancelled) return;
        setCourse(row ?? null);
        setError(null);
      })
      .catch((e: unknown) => !cancelled && setError(errorMessage(e)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [repo, id]);

  /** Ekran odağa geldiğinde yeniden okur. */
  const refresh = useCallback(async () => {
    try {
      setCourse((await repo.getById(id)) ?? null);
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [repo, id]);

  return { course, loading, error, refresh };
}
