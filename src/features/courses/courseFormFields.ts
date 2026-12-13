import type { CourseFormField } from './courseFormModel';

export interface FormFieldSpec {
  field: CourseFormField;
  label: string;
  numeric: boolean;
  /** Tablette bile tüm satırı kaplar. */
  full?: boolean;
}

export const COURSE_FORM_FIELDS: readonly FormFieldSpec[] = [
  { field: 'name', label: 'Ders adı', numeric: false, full: true },
  { field: 'term', label: 'Dönem (opsiyonel)', numeric: false, full: true },
  { field: 'weeklyHours', label: 'Haftalık saat', numeric: true },
  { field: 'theoryHours', label: 'Teori saati', numeric: true },
  { field: 'practiceHours', label: 'Uygulama saati', numeric: true },
  { field: 'absenceLimitPercent', label: 'Devamsızlık sınırı (%)', numeric: true },
  { field: 'passingGrade', label: 'Geçme notu', numeric: true },
  { field: 'finalMinGrade', label: 'Final alt sınırı (opsiyonel)', numeric: true },
];
