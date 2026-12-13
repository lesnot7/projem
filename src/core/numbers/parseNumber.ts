const NUMBER_PATTERN = /^-?(\d+\.?\d*|\.\d+)$/;

/**
 * Metni sayıya çevirir. Türkçe klavyedeki ondalık virgülü (2,5) kabul eder.
 * Boş veya geçersiz metin NaN döner; doğrulama bunu "Geçerli bir sayı girin" yapar
 * (boş alan sessizce 0 sayılmaz).
 */
export function parseNumber(text: string): number {
  const normalized = text.trim().replace(',', '.');
  return NUMBER_PATTERN.test(normalized) ? Number(normalized) : NaN;
}
