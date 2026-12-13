import { useCallback, useState } from 'react';

import { defaultNewName, type ComponentKind } from '@/core/grading';
import { errorMessage } from '@/core/errors/errorMessage';
import { useRepositories } from '@/features/shared/RepositoryProvider';

/** Satır içi akışın liste düzeyindeki işlemleri: boş satır ekleme ve silme. */
export function useComponentActions(courseId: string, refresh: () => Promise<void>) {
  const { gradeComponents } = useRepositories();
  const [focusId, setFocusId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const add = useCallback(
    async (kind: ComponentKind) => {
      try {
        // Bütünleme ağırlık taşımaz; diğerleri 0 ile başlar, not boş (girilmedi).
        const created = await gradeComponents.create({
          courseId,
          name: defaultNewName(kind),
          kind,
          weight: 0,
          score: null,
        });
        setError(null);
        setFocusId(created.id);
        await refresh();
      } catch (e) {
        setError(errorMessage(e));
      }
    },
    [gradeComponents, courseId, refresh],
  );

  const remove = useCallback(
    async (id: string) => {
      try {
        await gradeComponents.softDelete(id);
        setError(null);
        await refresh();
      } catch (e) {
        setError(errorMessage(e));
      }
    },
    [gradeComponents, refresh],
  );

  return { add, remove, focusId, error };
}
