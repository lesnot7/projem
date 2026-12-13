import type { ComponentKind } from './kind';
import type { GradingComponent, GradingCourse } from './types';

let seq = 0;

/** Test yardımcısı: kısa bileşen üretici. */
export function comp(
  kind: ComponentKind,
  weight: number,
  score: number | null,
  extra: Partial<GradingComponent> = {},
): GradingComponent {
  seq += 1;
  return {
    id: `c${seq}`,
    name: kind,
    kind,
    weight,
    score,
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...extra,
  };
}

export const course60: GradingCourse = { passingGrade: 60, finalMinGrade: 50 };
