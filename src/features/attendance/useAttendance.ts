import { useCallback, useEffect, useState } from 'react';

import { allowedAbsenceTypes, calculateAttendance, type AbsenceInput, type AttendanceResult } from '@/core/attendance';
import { errorMessage } from '@/core/errors/errorMessage';
import { useRepositories } from '@/features/shared/RepositoryProvider';
import type { Absence, Course } from '@/types/entities';
import { toAttendanceCourse } from './toAttendanceCourse';

interface Loaded {
  course: Course;
  absences: Absence[];
  result: AttendanceResult;
}

/** Dersin devamsızlık kayıtları ve hesaplanmış durumu; ekleme ve silme (soft delete). */
export function useAttendance(courseId: string) {
  const { courses, absences } = useRepositories();
  const [data, setData] = useState<Loaded | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (): Promise<Loaded | null> => {
    const course = await courses.getById(courseId);
    if (!course) return null;
    const list = await absences.listByCourse(courseId);
    return { course, absences: list, result: calculateAttendance(toAttendanceCourse(course), list) };
  }, [courses, absences, courseId]);

  useEffect(() => {
    let cancelled = false;
    load()
      .then((loaded) => !cancelled && setData(loaded))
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
    }
  }, [load]);

  /** Başarılıysa true; hata `error`'a yazılır. */
  const add = useCallback(
    async (input: AbsenceInput): Promise<boolean> => {
      try {
        await absences.create({ courseId, ...input });
        await refresh();
        return true;
      } catch (e) {
        setError(errorMessage(e));
        return false;
      }
    },
    [absences, courseId, refresh],
  );

  const remove = useCallback(
    async (id: string) => {
      try {
        await absences.softDelete(id);
        await refresh();
      } catch (e) {
        setError(errorMessage(e));
      }
    },
    [absences, refresh],
  );

  return {
    course: data?.course ?? null,
    absences: data?.absences ?? [],
    result: data?.result ?? null,
    allowed: data ? allowedAbsenceTypes(data.course) : { theory: false, practice: false },
    loading,
    error,
    refresh,
    add,
    remove,
  };
}
