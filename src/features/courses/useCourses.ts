import { useCallback, useEffect, useState } from 'react';

import type { Course } from '@/types/entities';
import { errorMessage } from '@/core/errors/errorMessage';
import { useRepositories } from '@/features/shared/RepositoryProvider';

/** Ders listesi: yükleme, yenileme ve silme (kaskad soft delete repository'de). */
export function useCourses() {
  const { courses: repo } = useRepositories();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // İlk yükleme.
  useEffect(() => {
    let cancelled = false;
    repo
      .list()
      .then((rows) => {
        if (cancelled) return;
        setCourses(rows);
        setError(null);
      })
      .catch((e: unknown) => !cancelled && setError(errorMessage(e)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [repo]);

  /** Ekran odağa geldiğinde veya bir işlemden sonra listeyi yeniden okur. */
  const refresh = useCallback(async () => {
    try {
      setCourses(await repo.list());
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [repo]);

  const remove = useCallback(
    async (id: string) => {
      await repo.softDelete(id);
      await refresh();
    },
    [repo, refresh],
  );

  return { courses, loading, error, refresh, remove };
}
