/** Kayan nokta gürültüsünü gidermek için 9 ondalığa yuvarlar (ham ortalama bununla saklanır). */
export function stabilize(x: number): number {
  return Math.round(x * 1e9) / 1e9;
}

/**
 * Tam sayıya yarımdan yukarı yuvarlar (59,5 → 60; 59,49 → 59).
 * Önce `stabilize` uygulanır ki 59,49999999999999 gibi gürültü sınırı bozmasın.
 * Notlar ≥ 0 olduğundan `floor(x + 0,5)` yeterlidir.
 */
export function roundHalfUp(x: number): number {
  return Math.floor(stabilize(x) + 0.5);
}
