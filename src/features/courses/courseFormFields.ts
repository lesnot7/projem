import type { CourseFormField, CourseFormState } from './courseFormModel';

export interface FormFieldSpec {
  field: CourseFormField;
  label: string;
  numeric: boolean;
  /** Tablette bile tüm satırı kaplar. */
  full?: boolean;
  /** Verilmezse her zaman görünür. */
  visible?: (values: CourseFormState) => boolean;
}

/** Uygulama saati girildiyse (> 0) uygulama devamsızlık limiti alanı açılır. */
const hasPractice = (v: CourseFormState) => Number(v.practiceHours.replace(',', '.')) > 0;

export const COURSE_FORM_FIELDS: readonly FormFieldSpec[] = [
  { field: 'name', label: 'Ders adı', numeric: false, full: true },
  { field: 'term', label: 'Dönem (opsiyonel)', numeric: false, full: true },
  { field: 'weeklyHours', label: 'Haftalık saat', numeric: true },
  { field: 'theoryHours', label: 'Teori saati', numeric: true },
  { field: 'practiceHours', label: 'Uygulama saati', numeric: true },
  { field: 'absenceLimitPercent', label: 'Devamsızlık sınırı (%)', numeric: true },
  { field: 'semesterWeeks', label: 'Dönem hafta sayısı', numeric: true },
  {
    field: 'practiceAbsenceLimitPercent',
    label: 'Uygulama devamsızlık sınırı (%, boş = genel)',
    numeric: true,
    visible: hasPractice,
  },
  { field: 'passingGrade', label: 'Geçme notu', numeric: true },
  { field: 'finalMinGrade', label: 'Final alt sınırı (opsiyonel)', numeric: true },
];
