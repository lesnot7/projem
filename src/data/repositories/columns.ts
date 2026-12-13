/** Tablo başına yazılabilir sütunlar (sistem alanları hariç). SQL'e yalnızca bu adlar girer. */
export const COURSE_COLUMNS = [
  'name',
  'term',
  'weeklyHours',
  'theoryHours',
  'practiceHours',
  'absenceLimitPercent',
  'semesterWeeks',
  'practiceAbsenceLimitPercent',
  'passingGrade',
  'finalMinGrade',
] as const;

export const GRADE_COMPONENT_COLUMNS = ['courseId', 'name', 'weight', 'score', 'kind'] as const;

export const ABSENCE_COLUMNS = ['courseId', 'date', 'hours', 'type', 'note'] as const;

export const FOCUS_SESSION_COLUMNS = [
  'courseId',
  'startedAt',
  'plannedEndAt',
  'completedAt',
  'durationMin',
  'type',
] as const;

export const SETTING_COLUMNS = ['key', 'value'] as const;

/** Her tabloda bulunan sistem sütunları. */
export const BASE_COLUMNS = ['id', 'createdAt', 'updatedAt', 'deletedAt'] as const;
