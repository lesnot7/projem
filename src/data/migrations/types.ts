export type BindValue = string | number | null;

/** expo-sqlite SQLiteDatabase'in migration'ın ihtiyaç duyduğu alt kümesi. */
export interface SqlExecutor {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params: BindValue[]): Promise<unknown>;
  getFirstAsync<T>(sql: string, params: BindValue[]): Promise<T | null>;
  getAllAsync<T>(sql: string, params: BindValue[]): Promise<T[]>;
}

export interface Migration {
  /** 1'den başlayan, ardışık sürüm numarası. */
  version: number;
  up: (db: SqlExecutor) => Promise<void>;
}
