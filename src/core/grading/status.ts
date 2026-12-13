import type { Slot } from './average';
import type { GradeStatus, GradingCourse } from './types';

export interface StatusInfo {
  status: GradeStatus;
  /** Etkin final notu (girilmişse bütünleme, değilse final); girilmediyse `null`. */
  effectiveFinal: number | null;
  /** Etkin final girilmiş ve `finalMinGrade` altında mı? */
  belowFinalMin: boolean;
}

/**
 * Geçti ⇔ yuvarlanmışOrtalama ≥ passingGrade VE (varsa) etkinFinal ≥ finalMinGrade
 * (baraj yuvarlanmamış notla karşılaştırılır).
 * Baraj altı kesin kayıptır: başka bileşen boş olsa da `fail`. Aksi halde girilmemiş
 * bileşen varken `pending`.
 */
export function computeStatus(
  course: GradingCourse,
  slots: readonly Slot[],
  rounded: number | null,
  complete: boolean,
): StatusInfo {
  const finalSlot = slots.find((s) => s.kind === 'final');
  const effectiveFinal = finalSlot?.score ?? null;
  const belowFinalMin =
    course.finalMinGrade !== null && effectiveFinal !== null && effectiveFinal < course.finalMinGrade;

  if (belowFinalMin) return { status: 'fail', effectiveFinal, belowFinalMin };
  if (!complete || rounded === null) return { status: 'pending', effectiveFinal, belowFinalMin };
  const status = rounded >= course.passingGrade ? 'pass' : 'fail';
  return { status, effectiveFinal, belowFinalMin };
}
