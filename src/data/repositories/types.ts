import { componentErrorMessage, type ComponentRuleCode } from '@/core/grading';
import type {
  Absence,
  BaseEntity,
  Course,
  EntityPatch,
  FocusSession,
  GradeComponent,
  NewEntity,
} from '../../types/entities';

export interface ListOptions {
  /** Yedekleme gibi durumlarda soft-delete kayıtları da getirir. */
  includeDeleted?: boolean;
}

/** UTC ISO-8601 zaman damgası üretir. */
export type Clock = () => string;
export type IdGenerator = () => string;

export interface RepositoryDeps {
  newId: IdGenerator;
  now: Clock;
}

export class NotFoundError extends Error {
  constructor(table: string, id: string) {
    super(`${table}: kayıt bulunamadı (${id})`);
    this.name = 'NotFoundError';
  }
}

/** Not bileşeni kuralı ihlali: `code` ekranın karar vermesi, `message` kullanıcıya gösterim içindir. */
export class ComponentRuleError extends Error {
  constructor(readonly code: ComponentRuleCode) {
    super(componentErrorMessage(code));
    this.name = 'ComponentRuleError';
  }
}

export interface Repository<T extends BaseEntity> {
  create(input: NewEntity<T>): Promise<T>;
  getById(id: string, opts?: ListOptions): Promise<T | null>;
  list(opts?: ListOptions): Promise<T[]>;
  /** Kayıt yoksa veya silinmişse NotFoundError. */
  update(id: string, patch: EntityPatch<T>): Promise<T>;
  /** Fiziksel silme yok; deletedAt set edilir. Zaten silinmişse no-op. */
  softDelete(id: string): Promise<void>;
}

/** softDelete bağlı grade_components, absences ve focus_sessions kayıtlarına kaskad eder. */
export interface CourseRepository extends Repository<Course> {
  /** Dersi ve varsayılan Vize %40 / Final %60 bileşenlerini tek transaction'da oluşturur. */
  createWithDefaults(input: NewEntity<Course>): Promise<Course>;
}

/** Oluşturma girdisi: `kind` verilmezse `regular`. */
export type NewGradeComponent = Omit<NewEntity<GradeComponent>, 'kind'> & {
  kind?: GradeComponent['kind'];
};

export interface GradeComponentRepository extends Repository<GradeComponent> {
  create(input: NewGradeComponent): Promise<GradeComponent>;
  listByCourse(courseId: string): Promise<GradeComponent[]>;
}

export interface AbsenceRepository extends Repository<Absence> {
  listByCourse(courseId: string): Promise<Absence[]>;
}

export interface FocusSessionRepository extends Repository<FocusSession> {
  listByCourse(courseId: string): Promise<FocusSession[]>;
  /** startedAt >= fromIso && startedAt < toIso */
  listByRange(fromIso: string, toIso: string): Promise<FocusSession[]>;
}

export interface SettingsRepository {
  get(key: string): Promise<string | null>;
  /** Yoksa ekler, varsa günceller; silinmiş satırı canlandırır. */
  set(key: string, value: string): Promise<void>;
  softDelete(key: string): Promise<void>;
}

/** Cihaza özgü, yedeğe girmeyen anahtar/değer deposu (`meta`): ör. çalışan pomodoro sayacı. */
export interface MetaRepository {
  /** Yoksa veya temizlenmişse `null`. */
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  /** Değeri temizler (fiziksel DELETE yok). */
  clear(key: string): Promise<void>;
}

export interface Repositories {
  courses: CourseRepository;
  gradeComponents: GradeComponentRepository;
  absences: AbsenceRepository;
  focusSessions: FocusSessionRepository;
  settings: SettingsRepository;
  meta: MetaRepository;
}
