import type { SqlExecutor } from '../migrations/types';
import type { Course } from '../../types/entities';
import { COURSE_COLUMNS } from './columns';
import { SqliteRepository } from './sqliteBase';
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

  /**
   * Dersi ve bağlı kayıtları tek transaction'da soft-delete eder; hata olursa
   * hiçbiri silinmez. Zaten silinmiş ders için no-op. Daha önce silinmiş alt
   * kayıtların deletedAt değeri korunur.
   */
  async softDelete(id: string): Promise<void> {
    const course = await this.getById(id);
    if (!course) return;

    const now = this.deps.now();
    await this.db.execAsync('BEGIN');
    try {
      for (const table of CHILD_TABLES) {
        await this.db.runAsync(
          `UPDATE ${table} SET deletedAt = ?, updatedAt = ? WHERE courseId = ? AND deletedAt IS NULL`,
          [now, now, id],
        );
      }
      await this.db.runAsync(
        'UPDATE courses SET deletedAt = ?, updatedAt = ? WHERE id = ? AND deletedAt IS NULL',
        [now, now, id],
      );
      await this.db.execAsync('COMMIT');
    } catch (error) {
      await this.db.execAsync('ROLLBACK');
      throw error;
    }
  }
}
