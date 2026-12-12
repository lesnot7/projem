import type { SqlExecutor } from '../migrations/types';
import type { GradeComponent } from '../../types/entities';
import { GRADE_COMPONENT_COLUMNS } from './columns';
import { SqliteRepository } from './sqliteBase';
import type { GradeComponentRepository, RepositoryDeps } from './types';

export class SqliteGradeComponentRepository
  extends SqliteRepository<GradeComponent>
  implements GradeComponentRepository
{
  constructor(db: SqlExecutor, deps: RepositoryDeps) {
    super(db, 'grade_components', GRADE_COMPONENT_COLUMNS, deps);
  }

  /** Eklenme sırasına göre. */
  listByCourse(courseId: string): Promise<GradeComponent[]> {
    return this.db.getAllAsync<GradeComponent>(
      'SELECT * FROM grade_components WHERE courseId = ? AND deletedAt IS NULL ORDER BY createdAt, id',
      [courseId],
    );
  }
}
