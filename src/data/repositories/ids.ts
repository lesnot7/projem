import { randomUUID } from 'expo-crypto';

import type { Clock, IdGenerator, RepositoryDeps } from './types';

export const newId: IdGenerator = () => randomUUID();

/** UTC ISO-8601 (ör. 2026-12-13T09:30:00.000Z). Yerel saate çevirme yalnızca UI'da. */
export const nowIso: Clock = () => new Date().toISOString();

export const defaultDeps: RepositoryDeps = { newId, now: nowIso };
