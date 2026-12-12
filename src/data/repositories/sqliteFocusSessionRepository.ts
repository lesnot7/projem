import type { SqlExecutor } from '../migrations/types';
import type { FocusSession } from '../../types/entities';
import { FOCUS_SESSION_COLUMNS } from './columns';
import { SqliteRepository } from './sqliteBase';
import type { FocusSessionRepository, RepositoryDeps } from './types';

export class SqliteFocusSessionRepository
  extends SqliteRepository<FocusSession>
  implements FocusSessionRepository
{
  constructor(db: SqlExecutor, deps: RepositoryDeps) {
    super(db, 'focus_sessions', FOCUS_SESSION_COLUMNS, deps);
  }

  /** Başlangıç zamanına göre, en yeni önce. */
  listByCourse(courseId: string): Promise<FocusSession[]> {
    return this.db.getAllAsync<FocusSession>(
      'SELECT * FROM focus_sessions WHERE courseId = ? AND deletedAt IS NULL ORDER BY startedAt DESC, id',
      [courseId],
    );
  }

  /** startedAt >= fromIso ve startedAt < toIso (UTC ISO), eskiden yeniye. */
  listByRange(fromIso: string, toIso: string): Promise<FocusSession[]> {
    return this.db.getAllAsync<FocusSession>(
      'SELECT * FROM focus_sessions WHERE startedAt >= ? AND startedAt < ? AND deletedAt IS NULL ORDER BY startedAt, id',
      [fromIso, toIso],
    );
  }
}
