import type { BindValue, SqlExecutor } from './types';

/**
 * Test için sahte executor: SQL'i yorumlamaz; çağrıları kaydeder ve
 * meta tablosunu bellekte taklit eder. Transaction'da meta yazımı BEGIN
 * anındaki hale döner (ROLLBACK).
 */
export class FakeExecutor implements SqlExecutor {
  log: string[] = [];
  meta = new Map<string, string>();
  failOn: string | null = null;
  private snapshot: Map<string, string> | null = null;

  async execAsync(sql: string): Promise<void> {
    this.log.push(sql.trim());
    if (this.failOn && sql.includes(this.failOn)) throw new Error(`fail: ${this.failOn}`);
    if (sql === 'BEGIN') this.snapshot = new Map(this.meta);
    if (sql === 'ROLLBACK' && this.snapshot) this.meta = this.snapshot;
  }

  async runAsync(sql: string, params: BindValue[]): Promise<unknown> {
    this.log.push(sql);
    if (sql.includes('INSERT OR REPLACE INTO meta')) {
      this.meta.set(String(params[0]), String(params[1]));
    }
    return {};
  }

  async getFirstAsync<T>(_sql: string, params: BindValue[]): Promise<T | null> {
    const value = this.meta.get(String(params[0]));
    return value === undefined ? null : ({ value } as T);
  }

  async getAllAsync<T>(): Promise<T[]> {
    return [];
  }
}
