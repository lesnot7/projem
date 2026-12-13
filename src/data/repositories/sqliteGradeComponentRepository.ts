import type { SqlExecutor } from '../migrations/types';
import { runInTransaction } from '../transaction';
import type { EntityPatch, GradeComponent } from '../../types/entities';
import { GRADE_COMPONENT_COLUMNS } from './columns';
import { assertCreatable, assertValues } from './componentRules';
import { SqliteRepository } from './sqliteBase';
import {
  ComponentRuleError,
  NotFoundError,
  type GradeComponentRepository,
  type NewGradeComponent,
  type RepositoryDeps,
} from './types';

export class SqliteGradeComponentRepository
  extends SqliteRepository<GradeComponent>
  implements GradeComponentRepository
{
  constructor(db: SqlExecutor, deps: RepositoryDeps) {
    super(db, 'grade_components', GRADE_COMPONENT_COLUMNS, deps);
  }

  /**
   * `kind` verilmezse `regular`. Kurallar (en fazla 1 final / 1 makeup, final yokken makeup
   * yok, not ve ağırlık 0–100) kontrol + ekleme tek transaction'da uygulanır; ihlalde
   * `ComponentRuleError`. `makeup` ağırlığı her zaman 0 kaydedilir.
   */
  create(input: NewGradeComponent): Promise<GradeComponent> {
    const kind = input.kind ?? 'regular';
    const weight = kind === 'makeup' ? 0 : input.weight;
    return runInTransaction(this.db, async (tx) => {
      const existing = await new SqliteGradeComponentRepository(tx, this.deps).listByCourse(
        input.courseId,
      );
      assertCreatable(existing, { kind, weight, score: input.score });
      return new SqliteRepository<GradeComponent>(
        tx,
        this.table,
        this.columns,
        this.deps,
      ).create({ ...input, kind, weight });
    });
  }

  /**
   * `kind` ve `courseId` oluşturulduktan sonra değişmez (yanlışsa silinip yeniden eklenir);
   * aynı değeri göndermek zararsızdır. Yalnızca verilen `weight`/`score` 0–100 doğrulanır:
   * tür kuralları sorulmaz, böylece merge'den kalan yinelenen `final` olan derste de not
   * girilebilir. `makeup` ağırlığı 0'da kalır. Kayıt yok/silinmişse `NotFoundError`.
   */
  async update(id: string, patch: EntityPatch<GradeComponent>): Promise<GradeComponent> {
    const row = await this.getById(id);
    if (!row) throw new NotFoundError(this.table, id);
    if (patch.kind !== undefined && patch.kind !== row.kind) {
      throw new ComponentRuleError('KIND_IMMUTABLE');
    }
    if (patch.courseId !== undefined && patch.courseId !== row.courseId) {
      throw new ComponentRuleError('COURSE_IMMUTABLE');
    }
    assertValues(patch);
    const weight = row.kind === 'makeup' && patch.weight !== undefined ? 0 : patch.weight;
    return super.update(id, { ...patch, weight });
  }

  /**
   * `final` silinince, derste başka aktif `final` kalmadıysa aktif `makeup` da aynı
   * transaction'da (aynı zaman damgasıyla) soft-delete edilir; hata olursa hiçbiri silinmez.
   * Diğer türlerde ve zaten silinmiş kayıtta davranış temel sınıfla aynıdır.
   */
  async softDelete(id: string): Promise<void> {
    const row = await this.getById(id);
    if (!row || row.kind !== 'final') return super.softDelete(id);

    const now = this.deps.now();
    await runInTransaction(this.db, async (tx) => {
      await tx.runAsync(
        'UPDATE grade_components SET deletedAt = ?, updatedAt = ? WHERE id = ? AND deletedAt IS NULL',
        [now, now, id],
      );
      const left = await tx.getFirstAsync<{ n: number }>(
        "SELECT COUNT(*) AS n FROM grade_components WHERE courseId = ? AND kind = 'final' AND deletedAt IS NULL",
        [row.courseId],
      );
      if ((left?.n ?? 0) > 0) return;
      await tx.runAsync(
        "UPDATE grade_components SET deletedAt = ?, updatedAt = ? WHERE courseId = ? AND kind = 'makeup' AND deletedAt IS NULL",
        [now, now, row.courseId],
      );
    });
  }

  /** Eklenme sırasına göre. */
  listByCourse(courseId: string): Promise<GradeComponent[]> {
    return this.db.getAllAsync<GradeComponent>(
      'SELECT * FROM grade_components WHERE courseId = ? AND deletedAt IS NULL ORDER BY createdAt, id',
      [courseId],
    );
  }
}
