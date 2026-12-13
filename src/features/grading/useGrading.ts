import { useCallback, useEffect, useState } from 'react';

import { calculateGrade, type GradeResult } from '@/core/grading';
import { errorMessage } from '@/core/errors/errorMessage';
import { useRepositories } from '@/features/shared/RepositoryProvider';
import type { Course, GradeComponent } from '@/types/entities';
import { toGradingComponent } from './toGradingComponent';

interface Loaded {
  course: Course;
  components: GradeComponent[];
  result: GradeResult;
}

/** Dersin bileşenleri ve hesaplanmış sonuç. Ekran odağa gelince `refresh` çağrılır. */
export function useGrading(courseId: string) {
  const { courses, gradeComponents } = useRepositories();
  const [data, setData] = useState<Loaded | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (): Promise<Loaded | null> => {
    const course = await courses.getById(courseId);
    if (!course) return null;
    const components = await gradeComponents.listByCourse(courseId);
    const result = calculateGrade(course, components.map(toGradingComponent));
    return { course, components, result };
  }, [courses, gradeComponents, courseId]);

  // İlk yükleme.
  useEffect(() => {
    let cancelled = false;
    load()
      .then((loaded) => {
        if (cancelled) return;
        setData(loaded);
        setError(null);
      })
      .catch((e: unknown) => !cancelled && setError(errorMessage(e)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [load]);

  const refresh = useCallback(async () => {
    try {
      setData(await load());
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [load]);

  return {
    course: data?.course ?? null,
    components: data?.components ?? [],
    result: data?.result ?? null,
    loading,
    error,
    refresh,
  };
}
