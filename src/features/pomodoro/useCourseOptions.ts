import { useEffect, useState } from 'react';

import { useRepositories } from '@/features/shared/RepositoryProvider';

export interface CourseOption {
  id: string;
  name: string;
}

/** Ders etiketi seçimi için aktif dersler (repository'den; `features/courses` import edilmez). */
export function useCourseOptions(): CourseOption[] {
  const { courses } = useRepositories();
  const [options, setOptions] = useState<CourseOption[]>([]);

  useEffect(() => {
    let cancelled = false;
    courses
      .list()
      .then((list) => !cancelled && setOptions(list.map((c) => ({ id: c.id, name: c.name }))))
      .catch(() => undefined); // etiket opsiyonel; okunamazsa "Dersiz" kalır
    return () => {
      cancelled = true;
    };
  }, [courses]);

  return options;
}
