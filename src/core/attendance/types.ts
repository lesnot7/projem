export type AbsenceType = 'theory' | 'practice';

/** Hesabın ihtiyaç duyduğu ders alanları (saat/yüzde). */
export interface AttendanceCourse {
  theoryHours: number;
  practiceHours: number;
  absenceLimitPercent: number;
  /** `null` = uygulama için de genel `absenceLimitPercent` geçerli. */
  practiceAbsenceLimitPercent: number | null;
  semesterWeeks: number;
}

export interface AbsenceEntry {
  type: AbsenceType;
  hours: number;
}

/**
 * Önem sırası (kötüye doğru): safe < critical < full < exceeded.
 * `none`: hiçbir türde ders saati yok, limit tanımlı değil.
 */
export type AttendanceStatus = 'none' | 'safe' | 'critical' | 'full' | 'exceeded';

export interface TypeAttendance {
  type: AbsenceType;
  /** Dönem boyunca toplam ders saati (haftalık × hafta). */
  totalHours: number;
  /** Kullanılan limit yüzdesi. */
  percent: number;
  /** İzin verilen devamsızlık saati (aşağı yuvarlanmış tam sayı). */
  limit: number;
  used: number;
  /** `max(0, limit − used)`. */
  remaining: number;
  /** `max(0, used − limit)`. */
  over: number;
  status: AttendanceStatus;
}

export interface AttendanceResult {
  /** Dersin o türde saati yoksa `null`. */
  theory: TypeAttendance | null;
  practice: TypeAttendance | null;
  /** İki türden daha kötüsü. */
  status: AttendanceStatus;
}
