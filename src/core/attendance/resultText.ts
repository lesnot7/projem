import { formatNumber } from '../numbers/formatNumber';
import type { AbsenceType, AttendanceStatus, TypeAttendance } from './types';

const STATUS: Record<AttendanceStatus, string> = {
  none: 'Limit tanımlı değil',
  safe: 'Güvende',
  critical: 'Kritik',
  full: 'Limit doldu',
  exceeded: 'Aşıldı',
};

export const TYPE_LABEL: Record<AbsenceType, string> = { theory: 'Teori', practice: 'Uygulama' };

export function attendanceStatusLabel(status: AttendanceStatus): string {
  return STATUS[status];
}

/** "Teori: 8 / 12 saat · 4 saat hakkın kaldı" gibi tek satır özet. */
export function typeSummary(t: TypeAttendance): string {
  const head = `${TYPE_LABEL[t.type]}: ${formatNumber(t.used)} / ${formatNumber(t.limit)} saat`;
  if (t.status === 'exceeded') return `${head} · Limit ${formatNumber(t.over)} saat aşıldı`;
  if (t.status === 'full') return `${head} · Hakkın kalmadı`;
  return `${head} · ${formatNumber(t.remaining)} saat hakkın kaldı`;
}
