import {
  validateComponents,
  type ComponentError,
  type ComponentKind,
  type GradingComponent,
} from '@/core/grading';
import type { GradeComponent } from '../../types/entities';
import { ComponentRuleError } from './types';

const NEW_ID = '__new__';

/** Veritabanı satırı → hesap motoru girdisi. */
export function toGrading(row: GradeComponent): GradingComponent {
  const { id, name, kind, weight, score, updatedAt } = row;
  return { id, name, kind, weight, score, updatedAt };
}

/**
 * Bileşen kuralları yalnızca repository `create`/`update` içindir; yedek içe aktarma
 * ham SQL kullandığı için bunlardan etkilenmez (yinelenen türler tolere edilir).
 */
export interface NewComponentValues {
  kind: ComponentKind;
  weight: number;
  score: number | null;
}

function throwFirst(errors: ComponentError[]): void {
  if (errors.length > 0) throw new ComponentRuleError(errors[0].code);
}

/**
 * Yeni bileşen eklenebilir mi? `existing` = dersin aktif bileşenleri. Yalnızca yeni satırın
 * doğurduğu ihlaller sayılır: merge'den kalan eski yinelenen `final`, `regular` eklemeyi engellemez.
 */
export function assertCreatable(existing: readonly GradeComponent[], input: NewComponentValues): void {
  const candidate: GradingComponent = {
    id: NEW_ID,
    name: '',
    kind: input.kind,
    weight: input.weight,
    score: input.score,
    updatedAt: '',
  };
  const result = validateComponents([...existing.map(toGrading), candidate]);
  if (result.ok) return;
  const mine = result.errors.filter(
    (e) =>
      e.componentId === NEW_ID ||
      (e.code === 'DUPLICATE_FINAL' && input.kind === 'final') ||
      (e.code === 'DUPLICATE_MAKEUP' && input.kind === 'makeup') ||
      (e.code === 'MAKEUP_WITHOUT_FINAL' && input.kind === 'makeup'),
  );
  throwFirst(mine);
}

/** `update` için: yalnızca verilen `weight`/`score` değerlerinin 0–100 aralığı. Tür kuralları sorulmaz. */
export function assertValues(patch: { weight?: number; score?: number | null }): void {
  const result = validateComponents([
    {
      id: NEW_ID,
      name: '',
      kind: 'regular',
      weight: patch.weight ?? 0,
      score: patch.score ?? null,
      updatedAt: '',
    },
  ]);
  if (!result.ok) throwFirst(result.errors);
}
