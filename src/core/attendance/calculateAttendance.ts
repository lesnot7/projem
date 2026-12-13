import type {
  AbsenceEntry,
  AbsenceType,
  AttendanceCourse,
  AttendanceResult,
  AttendanceStatus,
  TypeAttendance,
} from './types';

/** Limitin bu oranına ulaşınca durum "Kritik" olur. */
export const CRITICAL_RATIO = 0.75;

const RANK: Record<AttendanceStatus, number> = { none: 0, safe: 1, critical: 2, full: 3, exceeded: 4 };

/** İki durumdan kötü olanı. */
export function worseStatus(a: AttendanceStatus, b: AttendanceStatus): AttendanceStatus {
  return RANK[a] >= RANK[b] ? a : b;
}

/** Kayan nokta sapması 12'yi 11,999999'a düşürmesin: önce 9 ondalığa yuvarla, sonra aşağı al. */
export function limitHours(totalHours: number, percent: number): number {
  return Math.floor(Number(((totalHours * percent) / 100).toFixed(9)));
}

const roundSum = (n: number) => Number(n.toFixed(9));

function statusOf(used: number, limit: number): AttendanceStatus {
  if (used > limit) return 'exceeded';
  if (used === limit) return 'full'; // limit 0 ise hiç hakkın yok
  return used >= limit * CRITICAL_RATIO ? 'critical' : 'safe';
}

function forType(
  type: AbsenceType,
  weeklyHours: number,
  percent: number,
  weeks: number,
  absences: readonly AbsenceEntry[],
): TypeAttendance | null {
  if (!(weeklyHours > 0)) return null;
  const totalHours = roundSum(weeklyHours * weeks);
  const limit = limitHours(totalHours, percent);
  const used = roundSum(absences.filter((a) => a.type === type).reduce((s, a) => s + a.hours, 0));
  return {
    type,
    totalHours,
    percent,
    limit,
    used,
    remaining: Math.max(0, roundSum(limit - used)),
    over: Math.max(0, roundSum(used - limit)),
    status: statusOf(used, limit),
  };
}

/**
 * Teori ve uygulama için ayrı limit, kalan hak ve durum. Uygulama yüzdesi yoksa genel yüzde
 * geçer. `absences` yalnızca aktif (silinmemiş) kayıtlar olmalıdır. Genel durum ikisinden kötüsüdür.
 */
export function calculateAttendance(
  course: AttendanceCourse,
  absences: readonly AbsenceEntry[],
): AttendanceResult {
  const theory = forType('theory', course.theoryHours, course.absenceLimitPercent, course.semesterWeeks, absences);
  const practice = forType(
    'practice',
    course.practiceHours,
    course.practiceAbsenceLimitPercent ?? course.absenceLimitPercent,
    course.semesterWeeks,
    absences,
  );
  const status = worseStatus(theory?.status ?? 'none', practice?.status ?? 'none');
  return { theory, practice, status };
}
