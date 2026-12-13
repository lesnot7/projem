import type { AttendanceCourse } from '@/core/attendance';
import type { Course } from '@/types/entities';

export function toAttendanceCourse(c: Course): AttendanceCourse {
  return {
    theoryHours: c.theoryHours,
    practiceHours: c.practiceHours,
    absenceLimitPercent: c.absenceLimitPercent,
    practiceAbsenceLimitPercent: c.practiceAbsenceLimitPercent,
    semesterWeeks: c.semesterWeeks,
  };
}
