import type { Slot } from './average';
import { stabilize } from './round';
import type { ExamKind, GradeWarning, GradingCourse } from './types';

export interface TargetResult {
  /** Ham sayı (63,3333…; yuvarlanmaz). `null` = hesaplanamadı ya da gerekmiyor. */
  value: number | null;
  warnings: GradeWarning[];
}

const NONE: TargetResult = { value: null, warnings: [] };

/**
 * Final dilimindeki sınavdan (final ya da bütünleme; ağırlık aynı) "en az kaç almalısın".
 * Doğrudan `passingGrade` üzerinden: (geçme − diğerlerinin katkısı) / finalAğırlığı.
 * Girilmemiş diğer bileşenler 0 sayılır (`ASSUMED_ZERO`). `finalMinGrade` varsa
 * `max(hedef, finalMinGrade)`. Hedef > 100 → `UNREACHABLE`; hedef ≤ 0 ve baraj yok → `GUARANTEED`.
 * Ağırlık toplamı ≠ 100 ise hesap yapılmaz.
 */
export function computeTarget(
  course: GradingCourse,
  slots: readonly Slot[],
  exam: ExamKind,
): TargetResult {
  const finalSlot = slots.find((s) => s.kind === 'final');
  if (!finalSlot || finalSlot.weight <= 0) return NONE;
  const weightSum = stabilize(slots.reduce((s, x) => s + x.weight, 0));
  if (weightSum !== 100) return NONE;

  const others = slots.filter((s) => s.kind !== 'final');
  const warnings: GradeWarning[] = [];
  if (others.some((s) => s.score === null)) warnings.push({ code: 'ASSUMED_ZERO' });

  const contribution = others.reduce((s, x) => s + ((x.score ?? 0) * x.weight) / 100, 0);
  const raw = stabilize((course.passingGrade - contribution) / (finalSlot.weight / 100));
  const min = course.finalMinGrade;
  const value = min !== null && min > 0 ? Math.max(raw, min) : raw;

  if (value > 100) warnings.push({ code: 'UNREACHABLE', exam });
  if (value <= 0) {
    warnings.push({ code: 'GUARANTEED' });
    return { value: null, warnings };
  }
  return { value, warnings };
}
