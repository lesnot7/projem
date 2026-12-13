import type { Slot } from './average';
import { computeTarget, type TargetResult } from './target';
import type { GradeStatus, GradingCourse } from './types';

const NONE: TargetResult = { value: null, warnings: [] };

/**
 * Bütünlemeden en az kaç almalısın. Yalnızca final girilmiş, bütünleme girilmemiş ve
 * durum `fail` iken (ortalama yetmedi ya da baraj altında kaldı) hesaplanır.
 * Bütünleme final'in ağırlığını devraldığı için `computeTarget` aynı dilimle çözer.
 */
export function computeMakeupTarget(
  course: GradingCourse,
  slots: readonly Slot[],
  status: GradeStatus,
  makeupEntered: boolean,
): TargetResult {
  const finalSlot = slots.find((s) => s.kind === 'final');
  if (status !== 'fail' || makeupEntered || !finalSlot || finalSlot.score === null) return NONE;
  return computeTarget(course, slots, 'makeup');
}
