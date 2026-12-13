/** Bu genişlikten (dp) itibaren tablet düzeni: çift sütun. */
export const TABLET_MIN_WIDTH = 600;

/** Genişliğe göre sütun sayısı. Geçersiz genişlikte güvenli varsayılan: 1. */
export function columnsForWidth(width: number): 1 | 2 {
  if (!Number.isFinite(width)) return 1;
  return width >= TABLET_MIN_WIDTH ? 2 : 1;
}
