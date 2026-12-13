import type { GradingComponent } from '@/core/grading';
import type { GradeComponent } from '@/types/entities';

/** Veritabanı kaydı → hesap motoru girdisi. */
export function toGradingComponent(row: GradeComponent): GradingComponent {
  const { id, name, kind, weight, score, updatedAt } = row;
  return { id, name, kind, weight, score, updatedAt };
}
