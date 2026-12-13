import type { GradeWarning, GradeWarningCode } from './types';
import { warningMessage } from './warningMessages';

const CODES: GradeWarningCode[] = [
  'WEIGHT_SUM',
  'FINAL_MIN_FAILED',
  'ASSUMED_ZERO',
  'DUPLICATE_KIND',
  'UNREACHABLE',
  'GUARANTEED',
  'MAKEUP_WITHOUT_FINAL',
  'INVALID_INPUT',
];

describe('warningMessage', () => {
  it.each(CODES)('%s için boş olmayan Türkçe metin döndürür', (code) => {
    const text = warningMessage({ code, exam: 'final' } as GradeWarning);
    expect(text.length).toBeGreaterThan(10);
    expect(text).not.toContain(code);
  });

  it('UNREACHABLE sınava göre ayrışır', () => {
    expect(warningMessage({ code: 'UNREACHABLE', exam: 'final' })).toBe('Finalden 100 alsan bile geçemezsin.');
    expect(warningMessage({ code: 'UNREACHABLE', exam: 'makeup' })).toBe(
      'Bütünlemeden 100 alsan bile geçemezsin.',
    );
  });

  it('WEIGHT_SUM < 100: eksik ağırlığı ve girilen ağırlığı söyler', () => {
    const text = warningMessage({ code: 'WEIGHT_SUM', weightSum: 30, enteredWeight: 30 });
    expect(text).toBe(
      'Toplam ağırlık %30; kalan %70\'i de ekleyince sonuç netleşir. Ortalama yalnızca girilen %30 üzerinden hesaplandı.',
    );
  });

  it('WEIGHT_SUM < 100 ama hiçbir not girilmemişse ikinci cümle yoktur', () => {
    expect(warningMessage({ code: 'WEIGHT_SUM', weightSum: 40, enteredWeight: 0 })).toBe(
      'Toplam ağırlık %40; kalan %60\'i de ekleyince sonuç netleşir.',
    );
  });

  it('WEIGHT_SUM > 100: fazla olduğunu söyler', () => {
    expect(warningMessage({ code: 'WEIGHT_SUM', weightSum: 120, enteredWeight: 120 })).toBe(
      'Ağırlık toplamı %120; %100\'ü geçmemeli.',
    );
  });

  it('ASSUMED_ZERO ve GUARANTEED beklenen cümleleri verir', () => {
    expect(warningMessage({ code: 'ASSUMED_ZERO' })).toBe('Girilmemiş diğer sınav / ödevler 0 varsayıldı.');
    expect(warningMessage({ code: 'GUARANTEED' })).toBe('Geçme notunu şimdiden garantiledin.');
  });
});
