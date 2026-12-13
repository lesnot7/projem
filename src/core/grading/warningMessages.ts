import { formatNumber } from '../numbers/formatNumber';
import type { GradeWarning, GradeWarningCode } from './types';

const SIMPLE: Record<Exclude<GradeWarningCode, 'UNREACHABLE' | 'WEIGHT_SUM'>, string> = {
  FINAL_MIN_FAILED: 'Final (veya bütünleme) notu baraj notunun altında kaldığı için ders geçilemez.',
  ASSUMED_ZERO: 'Girilmemiş diğer sınav / ödevler 0 varsayıldı.',
  DUPLICATE_KIND:
    'Derste birden fazla Final veya Bütünleme var; en son güncellenen kullanıldı. Fazlalıkları silmen önerilir.',
  GUARANTEED: 'Geçme notunu şimdiden garantiledin.',
  MAKEUP_WITHOUT_FINAL: 'Bütünlemenin bağlı olduğu Final bulunamadı; bütünleme hesaba katılmadı.',
  INVALID_INPUT: 'Bir not veya ağırlık 0–100 aralığının dışında; sonuç hesaplanamadı.',
};

const pct = (n: number) => `%${formatNumber(n)}`;

/** Ağırlık toplamı < 100: eksik; > 100: fazla. Sayılar uyarının taşıdığı değerlerdir. */
function weightSumMessage(sum: number | undefined, entered: number | undefined): string {
  if (sum === undefined) return 'Ağırlık toplamı %100 değil; sonuç henüz kesin değil.';
  if (sum > 100) return `Ağırlık toplamı ${pct(sum)}; ${pct(100)}'ü geçmemeli.`;
  const base = `Toplam ağırlık ${pct(sum)}; kalan ${pct(100 - sum)}'i de ekleyince sonuç netleşir.`;
  return entered ? `${base} Ortalama yalnızca girilen ${pct(entered)} üzerinden hesaplandı.` : base;
}

/** Hesap uyarısının kullanıcıya gösterilecek Türkçe metni. */
export function warningMessage(warning: GradeWarning): string {
  if (warning.code === 'WEIGHT_SUM') return weightSumMessage(warning.weightSum, warning.enteredWeight);
  if (warning.code === 'UNREACHABLE') {
    return warning.exam === 'makeup'
      ? 'Bütünlemeden 100 alsan bile geçemezsin.'
      : 'Finalden 100 alsan bile geçemezsin.';
  }
  return SIMPLE[warning.code];
}
