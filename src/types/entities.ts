export interface BaseEntity {
  id: string;
  createdAt: string | null;
  updatedAt: string;
  deletedAt: string | null;
}

export interface Course extends BaseEntity {
  name: string;
  term: string | null;
  weeklyHours: number;
  theoryHours: number;
  practiceHours: number;
  absenceLimitPercent: number;
  /** Dönem hafta sayısı (devamsızlık limiti = haftalık saat × hafta × yüzde). */
  semesterWeeks: number;
  /** Uygulama için ayrı devamsızlık yüzdesi; `null` = genel `absenceLimitPercent`. */
  practiceAbsenceLimitPercent: number | null;
  passingGrade: number;
  finalMinGrade: number | null;
}

/** `makeup` = bütünleme: girilmişse `final`'in yerine geçer; ayrı ağırlık taşımaz (weight 0). */
export type ComponentKind = 'regular' | 'final' | 'makeup';

export interface GradeComponent extends BaseEntity {
  courseId: string;
  name: string;
  weight: number;
  score: number | null;
  /** Oluşturulduktan sonra değişmez. */
  kind: ComponentKind;
}

export type AbsenceType = 'theory' | 'practice';

export interface Absence extends BaseEntity {
  courseId: string;
  date: string;
  hours: number;
  type: AbsenceType;
  note: string | null;
}

export type FocusType = 'work' | 'break';

export interface FocusSession extends BaseEntity {
  courseId: string | null;
  startedAt: string;
  plannedEndAt: string;
  completedAt: string | null;
  durationMin: number;
  type: FocusType;
}

export interface Setting extends BaseEntity {
  key: string;
  value: string;
}

/** create girdisi: sistem alanları repository tarafından üretilir. */
export type NewEntity<T extends BaseEntity> = Omit<T, keyof BaseEntity>;
/** update girdisi: yalnızca değişen alanlar. */
export type EntityPatch<T extends BaseEntity> = Partial<NewEntity<T>>;
