import { computeAverage, effectiveSlots, resolveComponents } from './average';
import { computeMakeupTarget } from './makeupTarget';
import { roundHalfUp } from './round';
import { computeStatus } from './status';
import { computeTarget } from './target';
import type { GradeResult, GradeWarning, GradingComponent, GradingCourse } from './types';
import { hasValueErrors, validateComponents } from './validateComponents';

const INVALID: GradeResult = {
  average: null,
  rounded: null,
  status: 'pending',
  effectiveFinal: null,
  target: null,
  makeupTarget: null,
  warnings: [{ code: 'INVALID_INPUT' }],
};

function unique(warnings: GradeWarning[]): GradeWarning[] {
  const seen = new Set<string>();
  return warnings.filter((w) => {
    const key = `${w.code}:${w.exam ?? ''}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * Hesap motoru. Form doğrulamasının aksine (`validateComponents` yinelenen türü reddeder)
 * merge kaynaklı yinelenen final/makeup satırlarında en güncel `updatedAt`'i seçer ve
 * `DUPLICATE_KIND` uyarısı ekler. Not/ağırlık aralık dışıysa hesaplamaz (`INVALID_INPUT`).
 * Hedefler ham sayıdır; yalnızca `rounded` tam sayıya yuvarlanır.
 */
export function calculateGrade(
  course: GradingCourse,
  components: readonly GradingComponent[],
): GradeResult {
  if (hasValueErrors(validateComponents(components))) return INVALID;

  const resolved = resolveComponents(components);
  const slots = effectiveSlots(resolved);
  const info = computeAverage(slots);
  const rounded = info.average === null ? null : roundHalfUp(info.average);
  const { status, effectiveFinal, belowFinalMin } = computeStatus(
    course,
    slots,
    rounded,
    info.complete,
  );

  const warnings: GradeWarning[] = [...resolved.warnings];
  if (slots.length > 0 && info.weightSum !== 100) {
    warnings.push({ code: 'WEIGHT_SUM', weightSum: info.weightSum, enteredWeight: info.enteredWeight });
  }
  if (belowFinalMin) warnings.push({ code: 'FINAL_MIN_FAILED' });

  const finalSlot = slots.find((s) => s.kind === 'final');
  let target: number | null = null;
  if (finalSlot && finalSlot.score === null) {
    const t = computeTarget(course, slots, 'final');
    target = t.value;
    warnings.push(...t.warnings);
  }

  const makeupEntered = finalSlot?.exam === 'makeup';
  const m = computeMakeupTarget(course, slots, status, makeupEntered);
  warnings.push(...m.warnings);

  return {
    average: info.average,
    rounded,
    status,
    effectiveFinal,
    target,
    makeupTarget: m.value,
    warnings: unique(warnings),
  };
}
