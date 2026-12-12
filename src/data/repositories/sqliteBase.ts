import type { BindValue, SqlExecutor } from '../migrations/types';
import type { BaseEntity, EntityPatch, NewEntity } from '../../types/entities';
import {
  NotFoundError,
  type ListOptions,
  type Repository,
  type RepositoryDeps,
} from './types';

/** Tüm tablolar için ortak CRUD + soft delete. Fiziksel DELETE yoktur. */
export class SqliteRepository<T extends BaseEntity> implements Repository<T> {
  constructor(
    protected readonly db: SqlExecutor,
    protected readonly table: string,
    protected readonly columns: readonly string[],
    protected readonly deps: RepositoryDeps,
  ) {}

  async create(input: NewEntity<T>): Promise<T> {
    const id = this.deps.newId();
    const now = this.deps.now();
    const values = input as unknown as Record<string, BindValue | undefined>;
    const names = ['id', 'createdAt', 'updatedAt', 'deletedAt', ...this.columns];
    const params: BindValue[] = [id, now, now, null, ...this.columns.map((c) => values[c] ?? null)];
    await this.db.runAsync(
      `INSERT INTO ${this.table} (${names.join(', ')}) VALUES (${names.map(() => '?').join(', ')})`,
      params,
    );
    return this.mustGet(id);
  }

  async getById(id: string, opts: ListOptions = {}): Promise<T | null> {
    return this.db.getFirstAsync<T>(
      `SELECT * FROM ${this.table} WHERE id = ?${this.alive(opts)}`,
      [id],
    );
  }

  async list(opts: ListOptions = {}): Promise<T[]> {
    return this.db.getAllAsync<T>(
      `SELECT * FROM ${this.table} WHERE 1 = 1${this.alive(opts)} ORDER BY createdAt, id`,
      [],
    );
  }

  async update(id: string, patch: EntityPatch<T>): Promise<T> {
    const values = patch as unknown as Record<string, BindValue | undefined>;
    const keys = Object.keys(values).filter((k) => values[k] !== undefined);
    const unknown = keys.filter((k) => !this.columns.includes(k));
    if (unknown.length > 0) {
      throw new Error(`${this.table}: güncellenemeyen alan(lar): ${unknown.join(', ')}`);
    }
    const sets = [...keys.map((k) => `${k} = ?`), 'updatedAt = ?'];
    const params: BindValue[] = [...keys.map((k) => values[k] as BindValue), this.deps.now(), id];
    await this.db.runAsync(
      `UPDATE ${this.table} SET ${sets.join(', ')} WHERE id = ? AND deletedAt IS NULL`,
      params,
    );
    const row = await this.getById(id);
    if (!row) throw new NotFoundError(this.table, id);
    return row;
  }

  async softDelete(id: string): Promise<void> {
    const now = this.deps.now();
    await this.db.runAsync(
      `UPDATE ${this.table} SET deletedAt = ?, updatedAt = ? WHERE id = ? AND deletedAt IS NULL`,
      [now, now, id],
    );
  }

  protected alive(opts: ListOptions): string {
    return opts.includeDeleted ? '' : ' AND deletedAt IS NULL';
  }

  private async mustGet(id: string): Promise<T> {
    const row = await this.getById(id, { includeDeleted: true });
    if (!row) throw new NotFoundError(this.table, id);
    return row;
  }
}
