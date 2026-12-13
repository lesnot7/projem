import { useCallback, useEffect, useRef, useState } from 'react';

import {
  availableKinds,
  deleteCascadesToMakeup,
  hasWeightField,
  nextNameOnKindChange,
  validateComponentForm,
  type ComponentFormErrors,
  type ComponentFormField,
  type ComponentFormValues,
  type ComponentKind,
} from '@/core/grading';
import { errorMessage } from '@/core/errors/errorMessage';
import { formatNumber } from '@/core/numbers/formatNumber';
import { useRepositories } from '@/features/shared/RepositoryProvider';
import type { GradeComponent } from '@/types/entities';

const EMPTY: ComponentFormValues = { name: '', kind: 'regular', weight: '', score: '' };

function toValues(c: GradeComponent): ComponentFormValues {
  return {
    name: c.name,
    kind: c.kind,
    weight: c.kind === 'makeup' ? '' : formatNumber(c.weight),
    score: c.score === null ? '' : formatNumber(c.score),
  };
}

const sameValues = (a: ComponentFormValues, b: ComponentFormValues) =>
  a.name === b.name && a.kind === b.kind && a.weight === b.weight && a.score === b.score;

/** Not bileşeni formu. `componentId` verilirse düzenleme (tür değişmez), yoksa ekleme. */
export function useComponentForm(courseId: string, componentId?: string) {
  const { gradeComponents } = useRepositories();
  const isEdit = componentId !== undefined;
  const [values, setValues] = useState(EMPTY);
  const [initial, setInitial] = useState(EMPTY);
  const [others, setOthers] = useState<GradeComponent[]>([]); // dersin diğer aktif bileşenleri
  const [errors, setErrors] = useState<ComponentFormErrors>({});
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const busy = useRef(false);

  useEffect(() => {
    let cancelled = false;
    gradeComponents
      .listByCourse(courseId)
      .then((all) => {
        if (cancelled) return;
        const current = all.find((c) => c.id === componentId);
        if (isEdit && !current) return setNotFound(true);
        setOthers(all.filter((c) => c.id !== componentId));
        if (current) {
          setValues(toValues(current));
          setInitial(toValues(current));
        }
      })
      .catch((e: unknown) => !cancelled && setSaveError(errorMessage(e)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [gradeComponents, courseId, componentId, isEdit]);

  const setField = useCallback((field: ComponentFormField, text: string) => {
    setValues((prev) => ({ ...prev, [field]: text }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  }, []);

  /** Yalnızca eklemede; kapalı türler seçilemez, ad yalnızca otomatik öneriyse güncellenir. */
  const setKind = useCallback(
    (kind: ComponentKind) => {
      if (isEdit || !availableKinds(others)[kind]) return;
      setValues((prev) => ({ ...prev, kind, name: nextNameOnKindChange(prev.name, prev.kind, kind) }));
    },
    [isEdit, others],
  );

  const run = useCallback(async (action: () => Promise<void>): Promise<boolean> => {
    if (busy.current) return false;
    busy.current = true;
    setSaving(true);
    setSaveError(null);
    try {
      await action();
      setDone(true);
      return true;
    } catch (e) {
      setSaveError(errorMessage(e));
      return false;
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }, []);

  const save = useCallback(async (): Promise<boolean> => {
    if (busy.current) return false;
    const result = validateComponentForm(values);
    if (!result.ok) {
      setErrors(result.errors);
      return false;
    }
    setErrors({});
    const { name, weight, score } = result.value;
    return run(async () => {
      if (componentId === undefined) {
        await gradeComponents.create({ courseId, name, kind: values.kind, weight, score });
      } else {
        // Tür değişmez; bütünlemede ağırlık hiç gönderilmez (repository 0 tutar).
        await gradeComponents.update(componentId, hasWeightField(values.kind) ? { name, weight, score } : { name, score });
      }
    });
  }, [values, courseId, componentId, gradeComponents, run]);

  const remove = useCallback(async (): Promise<boolean> => {
    if (componentId === undefined) return false;
    return run(() => gradeComponents.softDelete(componentId));
  }, [componentId, gradeComponents, run]);

  const self = { id: componentId ?? '', kind: values.kind };
  return {
    values,
    errors,
    setField,
    setKind,
    isEdit,
    loading,
    notFound,
    saving,
    saveError,
    done,
    kinds: availableKinds(others),
    showWeight: hasWeightField(values.kind),
    /** Silme onayında: bağlı bütünleme de silinecek mi? */
    deleteCascades: deleteCascadesToMakeup(self, [...others, self]),
    isDirty: !done && !sameValues(values, initial),
    save,
    remove,
  };
}
