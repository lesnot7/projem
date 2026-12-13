import type { SqlExecutor } from '../migrations/types';
import type { EntityPatch, GradeComponent } from '../../types/entities';
import { GRADE_COMPONENT_COLUMNS } from './columns';
import { SqliteRepository } from './sqliteBase';
import type { GradeComponentRepository, NewGradeComponent, RepositoryDeps } from './types';

export class SqliteGradeComponentRepository
  extends SqliteRepository<GradeComponent>
  implements GradeComponentRepository
{
  constructor(db: SqlExecutor, deps: RepositoryDeps) {
    super(db, 'grade_components', GRADE_COMPONENT_COLUMNS, deps);
  }

  /** `kind` verilmezse `regular`. */
  create(input: NewGradeComponent): Promise<GradeComponent> {
    return super.create({ ...input, kind: input.kind ?? 'regular' });
  }

  /** Bileşen türü oluşturulduktan sonra değişmez (yanlışsa silinip yeniden eklenir). */
  update(id: string, patch: EntityPatch<GradeComponent>): Promise<GradeComponent> {
    if (patch.kind !== undefined) {
      return Promise.reject(new Error('Bileşen türü değiştirilemez.'));
    }
    return super.update(id, patch);
  }

  /** Eklenme sırasına göre. */
  listByCourse(courseId: string): Promise<GradeComponent[]> {
    return this.db.getAllAsync<GradeComponent>(
      'SELECT * FROM grade_components WHERE courseId = ? AND deletedAt IS NULL ORDER BY createdAt, id',
      [courseId],
    );
  }
}
