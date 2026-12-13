import { useCallback, useEffect, useRef, useState } from 'react';

import { validateCourse, type CourseErrors } from '@/core/courses/validateCourse';
import {
  courseToForm,
  defaultFormState,
  formToInput,
  isSameForm,
  type CourseFormField,
  type CourseFormState,
} from './courseFormModel';
import { errorMessage } from '@/core/errors/errorMessage';
import { useRepositories } from '@/features/shared/RepositoryProvider';

/**
 * Ders formu. `courseId` verilirse düzenleme, verilmezse yeni kayıt modudur.
 * `done`, kaydetme/silme tamamlandığında true olur; ekran bunu görünce geri döner
 * (bu anda `isDirty` zaten false'tur, "değişiklikler kaybolacak" uyarısı çıkmaz).
 * `deleted`, çıkışın silme nedeniyle olduğunu belirtir (ekran detaya değil listeye döner).
 */
export function useCourseForm(courseId?: string) {
  const { courses } = useRepositories();
  const isEdit = courseId !== undefined;

  const [values, setValues] = useState<CourseFormState>(defaultFormState);
  const [initial, setInitial] = useState<CourseFormState>(defaultFormState);
  const [errors, setErrors] = useState<CourseErrors>({});
  const [loading, setLoading] = useState(isEdit);
  const [notFound, setNotFound] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [deleted, setDeleted] = useState(false); // silindiyse geri dönülecek detay ekranı artık yok
  const busy = useRef(false); // state'ten hızlı: çift dokunuşu eşzamanlı engeller

  useEffect(() => {
    if (courseId === undefined) return;
    let cancelled = false;
    courses
      .getById(courseId)
      .then((course) => {
        if (cancelled) return;
        if (!course) {
          setNotFound(true);
        } else {
          const form = courseToForm(course);
          setValues(form);
          setInitial(form);
        }
      })
      .catch((e: unknown) => !cancelled && setSaveError(errorMessage(e)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [courses, courseId]);

  const setField = useCallback((field: CourseFormField, text: string) => {
    setValues((prev) => ({ ...prev, [field]: text }));
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }, []);

  /** Çalışırken ikinci çağrı false döner ve hiçbir şey yapmaz. */
  const run = useCallback(async (action: () => Promise<void>, isDelete = false): Promise<boolean> => {
    if (busy.current) return false;
    busy.current = true;
    setSaving(true);
    setSaveError(null);
    try {
      await action();
      if (isDelete) setDeleted(true);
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
    const result = validateCourse(formToInput(values));
    if (!result.ok) {
      setErrors(result.errors);
      return false;
    }
    setErrors({});
    return run(async () => {
      if (courseId !== undefined) await courses.update(courseId, result.value);
      else await courses.createWithDefaults(result.value);
    });
  }, [values, courseId, courses, run]);

  const remove = useCallback(async (): Promise<boolean> => {
    if (courseId === undefined) return false;
    return run(() => courses.softDelete(courseId), true);
  }, [courseId, courses, run]);

  return {
    values,
    errors,
    setField,
    isEdit,
    loading,
    notFound,
    saving,
    saveError,
    done,
    deleted,
    isDirty: !done && !isSameForm(values, initial),
    save,
    remove,
  };
}
