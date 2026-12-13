import { migration0001 } from './0001_initial';
import { migration0002 } from './0002_component_kind';
import type { Migration } from './types';

export const migrations: Migration[] = [migration0001, migration0002];

export const LATEST_SCHEMA_VERSION = migrations[migrations.length - 1].version;

export type { Migration, SqlExecutor } from './types';
export { runMigrations } from './runner';
