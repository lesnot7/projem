import type { SqlExecutor } from '../migrations/types';
import type { Absence } from '../../types/entities';
import { ABSENCE_COLUMNS } from './columns';
import { SqliteRepository } from './sqliteBase';
import type { AbsenceRepository, RepositoryDeps } from './types';

export class SqliteAbsenceRepository
  extends SqliteRepository<Absence>
  implements AbsenceRepository
{
  constructor(db: SqlExecutor, deps: RepositoryDeps) {
    super(db, 'absences', ABSENCE_COLUMNS, deps);
  }

  /** En yeni tarih önce. */
  listByCourse(courseId: string): Promise<Absence[]> {
    return this.db.getAllAsync<Absence>(
      'SELECT * FROM absences WHERE courseId = ? AND deletedAt IS NULL ORDER BY date DESC, id',
      [courseId],
    );
  }
}
