import type { GradeWarning, GradeWarningCode } from './types';

const SIMPLE: Record<Exclude<GradeWarningCode, 'UNREACHABLE'>, string> = {
  WEIGHT_SUM: 'Ağırlıkların toplamı %100 değil; "en az kaç almalısın" hesabı yapılamadı.',
  FINAL_MIN_FAILED: 'Final (veya bütünleme) notu baraj notunun altında kaldığı için ders geçilemez.',
  ASSUMED_ZERO: 'Girilmemiş diğer bileşenler 0 varsayıldı.',
  DUPLICATE_KIND:
    'Derste birden fazla Final veya Bütünleme var; en son güncellenen kullanıldı. Fazlalıkları silmen önerilir.',
  GUARANTEED: 'Geçme notunu şimdiden garantiledin.',
  MAKEUP_WITHOUT_FINAL: 'Bütünlemenin bağlı olduğu Final bulunamadı; bütünleme hesaba katılmadı.',
  INVALID_INPUT: 'Bir not veya ağırlık 0–100 aralığının dışında; sonuç hesaplanamadı.',
};

/** Hesap uyarısının kullanıcıya gösterilecek Türkçe metni. */
export function warningMessage(warning: GradeWarning): string {
  if (warning.code === 'UNREACHABLE') {
    return warning.exam === 'makeup'
      ? 'Bütünlemeden 100 alsan bile geçemezsin.'
      : 'Finalden 100 alsan bile geçemezsin.';
  }
  return SIMPLE[warning.code];
}
