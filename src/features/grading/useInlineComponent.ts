import { useCallback, useRef, useState } from 'react';

import {
  hasWeightField,
  validateComponentForm,
  type ComponentFormErrors,
  type ComponentFormField,
  type ComponentFormValues,
} from '@/core/grading';
import { errorMessage } from '@/core/errors/errorMessage';
import { formatNumber } from '@/core/numbers/formatNumber';
import { useRepositories } from '@/features/shared/RepositoryProvider';
import type { GradeComponent } from '@/types/entities';

function toValues(c: GradeComponent): ComponentFormValues {
  return {
    name: c.name,
    kind: c.kind,
    weight: c.kind === 'makeup' ? '' : formatNumber(c.weight),
    score: c.score === null ? '' : formatNumber(c.score),
  };
}

/**
 * Satır içi kart: alanlar yerel taslakta tutulur, odaktan çıkınca (`commit`) doğrulanıp
 * repository'ye yazılır. Geçersiz taslak yazılmaz; hata alanın altında kalır.
 * Kayıtlar sıraya girer, böylece art arda blur'lar birbirini ezmez.
 */
export function useInlineComponent(component: GradeComponent, onSaved: () => void) {
  const { gradeComponents } = useRepositories();
  const [values, setValues] = useState(() => toValues(component));
  const [errors, setErrors] = useState<ComponentFormErrors>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const latest = useRef(values);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const saved = useRef(component);

  const setField = useCallback((field: ComponentFormField, text: string) => {
    latest.current = { ...latest.current, [field]: text };
    setValues(latest.current);
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  }, []);

  const save = useCallback(async () => {
    const result = validateComponentForm(latest.current);
    if (!result.ok) return setErrors(result.errors);
    setErrors({});
    const { name, weight, score } = result.value;
    const cur = saved.current;
    const weightChanged = hasWeightField(cur.kind) && weight !== cur.weight;
    if (name === cur.name && score === cur.score && !weightChanged) return;
    try {
      // Bütünlemede ağırlık hiç gönderilmez (repository 0 tutar).
      saved.current = await gradeComponents.update(
        cur.id,
        hasWeightField(cur.kind) ? { name, weight, score } : { name, score },
      );
      setSaveError(null);
      onSaved();
    } catch (e) {
      setSaveError(errorMessage(e));
    }
  }, [gradeComponents, onSaved]);

  /** Alan odaktan çıkınca çağrılır. */
  const commit = useCallback(() => {
    queue.current = queue.current.then(save);
    return queue.current;
  }, [save]);

  return { values, errors, saveError, setField, commit };
}
