import type { SqlExecutor } from '../migrations/types';
import { defaultDeps } from './ids';
import { SqliteAbsenceRepository } from './sqliteAbsenceRepository';
import { SqliteCourseRepository } from './sqliteCourseRepository';
import { SqliteFocusSessionRepository } from './sqliteFocusSessionRepository';
import { SqliteGradeComponentRepository } from './sqliteGradeComponentRepository';
import { SqliteMetaRepository } from './sqliteMetaRepository';
import { SqliteSettingsRepository } from './sqliteSettingsRepository';
import type { Repositories, RepositoryDeps } from './types';

/** Tüm repository'leri tek bağlantı üzerinde kurar. Ekran ve hook'lar yalnızca arayüzleri görür. */
export function createRepositories(
  db: SqlExecutor,
  deps: RepositoryDeps = defaultDeps,
): Repositories {
  return {
    courses: new SqliteCourseRepository(db, deps),
    gradeComponents: new SqliteGradeComponentRepository(db, deps),
    absences: new SqliteAbsenceRepository(db, deps),
    focusSessions: new SqliteFocusSessionRepository(db, deps),
    settings: new SqliteSettingsRepository(db, deps),
    meta: new SqliteMetaRepository(db),
  };
}

export { ComponentRuleError, NotFoundError } from './types';
export type {
  AbsenceRepository,
  CourseRepository,
  FocusSessionRepository,
  GradeComponentRepository,
  MetaRepository,
  ListOptions,
  Repositories,
  RepositoryDeps,
  SettingsRepository,
} from './types';
