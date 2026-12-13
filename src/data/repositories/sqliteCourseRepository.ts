import type { SqlExecutor } from '../migrations/types';
import { runInTransaction } from '../transaction';
import { DEFAULT_COMPONENTS } from '@/core/grading';
import type { Course, NewEntity } from '../../types/entities';
import { COURSE_COLUMNS } from './columns';
import { SqliteRepository } from './sqliteBase';
import { SqliteGradeComponentRepository } from './sqliteGradeComponentRepository';
import type { CourseRepository, RepositoryDeps } from './types';

/** Ders silinince bu tablolardaki bağlı kayıtlar da soft-delete edilir. */
const CHILD_TABLES = ['grade_components', 'absences', 'focus_sessions'] as const;

export class SqliteCourseRepository
  extends SqliteRepository<Course>
  implements CourseRepository
{
  constructor(db: SqlExecutor, deps: RepositoryDeps) {
    super(db, 'courses', COURSE_COLUMNS, deps);
  }

  async createWithDefaults(input: NewEntity<Course>): Promise<Course> {
    return runInTransaction(this.db, async (tx) => {
      const course = await new SqliteCourseRepository(tx, this.deps).create(input);
      const components = new SqliteGradeComponentRepository(tx, this.deps);
      for (const c of DEFAULT_COMPONENTS) await components.create({ ...c, courseId: course.id });
      return course;
    });
  }

  /**
   * Dersi ve bağlı kayıtları tek transaction'da soft-delete eder (`runInTransaction`);
   * hata olursa hiçbiri silinmez. Zaten silinmiş ders için no-op. Daha önce silinmiş alt
   * kayıtların deletedAt değeri korunur.
   */
  async softDelete(id: string): Promise<void> {
    const course = await this.getById(id);
    if (!course) return;

    const now = this.deps.now();
    // Dışarıda açık bir transaction varsa (this.db bir tx ise) savepoint olarak katılır.
    await runInTransaction(this.db, async (tx) => {
      for (const table of CHILD_TABLES) {
        await tx.runAsync(
          `UPDATE ${table} SET deletedAt = ?, updatedAt = ? WHERE courseId = ? AND deletedAt IS NULL`,
          [now, now, id],
        );
      }
      await tx.runAsync(
        'UPDATE courses SET deletedAt = ?, updatedAt = ? WHERE id = ? AND deletedAt IS NULL',
        [now, now, id],
      );
    });
  }
}
