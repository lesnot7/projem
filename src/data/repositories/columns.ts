/** Tablo başına yazılabilir sütunlar (sistem alanları hariç). SQL'e yalnızca bu adlar girer. */
export const COURSE_COLUMNS = [
  'name',
  'term',
  'weeklyHours',
  'theoryHours',
  'practiceHours',
  'absenceLimitPercent',
  'passingGrade',
  'finalMinGrade',
] as const;

export const GRADE_COMPONENT_COLUMNS = ['courseId', 'name', 'weight', 'score'] as const;

export const ABSENCE_COLUMNS = ['courseId', 'date', 'hours', 'type', 'note'] as const;

export const FOCUS_SESSION_COLUMNS = [
  'courseId',
  'startedAt',
  'plannedEndAt',
  'completedAt',
  'durationMin',
  'type',
] as const;
