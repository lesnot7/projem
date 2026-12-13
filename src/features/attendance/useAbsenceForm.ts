import { useCallback, useState } from 'react';

import {
  formatDay,
  localDayIso,
  shiftDayIso,
  validateAbsence,
  type AbsenceErrors,
  type AbsenceFormValues,
  type AbsenceInput,
  type AbsenceType,
} from '@/core/attendance';

type Allowed = Record<AbsenceType, boolean>;

const firstAllowed = (allowed: Allowed): AbsenceType => (allowed.theory ? 'theory' : 'practice');

/** Yeni devamsızlık formu: tarih varsayılanı YEREL bugün; "Bugün/Dün" kısayolları. */
export function useAbsenceForm(
  allowed: Allowed,
  onSubmit: (input: AbsenceInput) => Promise<boolean>,
  now: () => Date = () => new Date(),
) {
  const [values, setValues] = useState<AbsenceFormValues>(() => ({
    date: formatDay(localDayIso(now())),
    hours: '',
    type: firstAllowed(allowed),
    note: '',
  }));
  const [errors, setErrors] = useState<AbsenceErrors>({});
  const [saving, setSaving] = useState(false);

  const setField = useCallback(<K extends keyof AbsenceFormValues>(key: K, value: AbsenceFormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }, []);

  /** `daysAgo`: 0 = bugün, 1 = dün (yerel takvim günü). */
  const setDaysAgo = useCallback(
    (daysAgo: number) => setField('date', formatDay(shiftDayIso(localDayIso(now()), -daysAgo))),
    [now, setField],
  );

  const submit = useCallback(async () => {
    if (saving) return;
    // Seçili tür sonradan kapalı hale geldiyse (ders saatleri değişti) ilk açık türe düş.
    const type = allowed[values.type] ? values.type : firstAllowed(allowed);
    const result = validateAbsence({ ...values, type }, allowed);
    if (!result.ok) return setErrors(result.errors);
    setSaving(true);
    try {
      if (await onSubmit(result.value)) setValues((prev) => ({ ...prev, hours: '', note: '' }));
    } finally {
      setSaving(false);
    }
  }, [saving, allowed, values, onSubmit]);

  return { values, errors, saving, setField, setDaysAgo, submit };
}
