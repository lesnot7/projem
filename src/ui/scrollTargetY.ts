export interface ScrollTargetInput {
  /** Alanın kaydırılan içerik içindeki üst/alt kenarı (dp). */
  fieldTop: number;
  fieldBottom: number;
  /** Şu anki kaydırma konumu. */
  scrollY: number;
  /** Klavyenin kapatmadığı görünür yükseklik. */
  viewportHeight: number;
  /** Alanın kenarlara bırakacağı boşluk. */
  margin?: number;
}

/**
 * Odaktaki alanı görünür tutmak için hedef kaydırma konumunu hesaplar. Alan zaten
 * görünürse `scrollY` aynen döner. Alan görünür yükseklikten uzunsa üst kenara hizalanır.
 * Geçersiz (sonlu olmayan) girdide kaydırma konumu değişmez.
 */
export function scrollTargetY({
  fieldTop,
  fieldBottom,
  scrollY,
  viewportHeight,
  margin = 16,
}: ScrollTargetInput): number {
  if (![fieldTop, fieldBottom, scrollY, viewportHeight, margin].every(Number.isFinite)) {
    return scrollY;
  }
  if (viewportHeight <= 0) return scrollY;

  const top = fieldTop - margin;
  const bottom = fieldBottom + margin;
  if (top >= scrollY && bottom <= scrollY + viewportHeight) return scrollY;
  if (top < scrollY || bottom - top > viewportHeight) return Math.max(0, top);
  return Math.max(0, bottom - viewportHeight);
}
