/**
 * Sayıyı Türkçe ondalık virgülle yazar, gereksiz sıfırları atar: 4 → "4", 2.5 → "2,5",
 * 72.456 → "72,46". Binlik ayırıcı yok. Sonlu olmayan değer ("NaN", sonsuz) boş metin döner.
 * `Intl` kullanılmaz; cihaz yerel ayarından bağımsızdır. `parseNumber` çıktıyı geri okur.
 */
export function formatNumber(value: number, maxFractionDigits = 2): string {
  if (!Number.isFinite(value)) return '';
  const rounded = Number(value.toFixed(maxFractionDigits)); // -0 dahil sondaki sıfırları atar
  return String(rounded === 0 ? 0 : rounded).replace('.', ',');
}
