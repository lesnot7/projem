/** Yüzde ve not alanları için tek kaynak: 0–100 (uçlar dahil). */
export const PERCENT_MIN = 0;
export const PERCENT_MAX = 100;

export function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

/** Sonlu ve [0, 100] aralığında mı? Ders formu, not ve yedek doğrulaması bunu kullanır. */
export function isPercent(v: unknown): v is number {
  return isFiniteNumber(v) && v >= PERCENT_MIN && v <= PERCENT_MAX;
}
