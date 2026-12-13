import type { ComponentKind } from './kind';

/** Hesap motorunun gördüğü bileşen: entity'nin yalnızca gerekli alanları. */
export interface GradingComponent {
  id: string;
  name: string;
  kind: ComponentKind;
  weight: number;
  /** `null` = girilmedi, `0` = sıfır not. */
  score: number | null;
  /** UTC ISO-8601; yinelenen türde en günceli seçmek için. */
  updatedAt: string;
}

export interface GradingCourse {
  passingGrade: number;
  finalMinGrade: number | null;
}

/** Hedefin hangi sınava ait olduğu. */
export type ExamKind = 'final' | 'makeup';

export type GradeStatus = 'pass' | 'fail' | 'pending';

export type GradeWarningCode =
  | 'WEIGHT_SUM' // ağırlık toplamı 100 değil; durum `pending`, hedef hesabı kapalı
  | 'ASSUMED_ZERO' // girilmemiş diğer bileşenler hedefte 0 varsayıldı
  | 'DUPLICATE_KIND' // birden çok final/makeup; en güncel satır kullanıldı
  | 'MAKEUP_WITHOUT_FINAL' // final yok; bütünleme yok sayıldı
  | 'FINAL_MIN_FAILED' // etkin final baraj altında
  | 'UNREACHABLE' // hedef > 100 (exam alanı hangi sınav)
  | 'GUARANTEED' // geçme notu şimdiden garanti, baraj yok
  | 'INVALID_INPUT'; // not/ağırlık aralık dışı; sonuç hesaplanmadı

export interface GradeWarning {
  code: GradeWarningCode;
  exam?: ExamKind;
  /** Yalnızca `WEIGHT_SUM`: tüm bileşenlerin ve notu girilenlerin ağırlık toplamı. */
  weightSum?: number;
  enteredWeight?: number;
}

export interface GradeResult {
  /** Girilmiş bileşenlerin ağırlıklı ortalaması (9 ondalığa stabilize, yuvarlanmamış). */
  average: number | null;
  /** Yarımdan yukarı yuvarlanmış tam sayı; geçme karşılaştırması bununla yapılır. */
  rounded: number | null;
  status: GradeStatus;
  /** Etkin final notu (girilmişse bütünleme, değilse final). */
  effectiveFinal: number | null;
  /** Finalden en az (ham sayı, yuvarlanmaz). */
  target: number | null;
  /** Bütünlemeden en az (ham sayı, yuvarlanmaz). */
  makeupTarget: number | null;
  warnings: GradeWarning[];
}
