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

  it('ASSUMED_ZERO ve GUARANTEED beklenen cümleleri verir', () => {
    expect(warningMessage({ code: 'ASSUMED_ZERO' })).toBe('Girilmemiş diğer bileşenler 0 varsayıldı.');
    expect(warningMessage({ code: 'GUARANTEED' })).toBe('Geçme notunu şimdiden garantiledin.');
  });
});
