import { isPercent } from '../numbers/ranges';
import type { GradingComponent } from './types';

export type ComponentErrorCode =
  | 'DUPLICATE_FINAL'
  | 'DUPLICATE_MAKEUP'
  | 'MAKEUP_WITHOUT_FINAL'
  | 'INVALID_SCORE'
  | 'INVALID_WEIGHT';

export interface ComponentError {
  code: ComponentErrorCode;
  /** Hatalı bileşen (ders düzeyindeki hatalarda `null`). */
  componentId: string | null;
}

export type ValidationResult = { ok: true } | { ok: false; errors: ComponentError[] };

/**
 * Form doğrulaması (katı): derste ≤1 final, ≤1 makeup, makeup için final şart,
 * not ve ağırlık 0–100. Ağırlık toplamı burada hata değildir (hesap tarafında uyarı).
 * Hesap motoru yinelenen türü reddetmez; bkz. `resolveComponents`.
 */
export function validateComponents(components: readonly GradingComponent[]): ValidationResult {
  const errors: ComponentError[] = [];
  const finals = components.filter((c) => c.kind === 'final');
  const makeups = components.filter((c) => c.kind === 'makeup');

  if (finals.length > 1) errors.push({ code: 'DUPLICATE_FINAL', componentId: null });
  if (makeups.length > 1) errors.push({ code: 'DUPLICATE_MAKEUP', componentId: null });
  if (makeups.length > 0 && finals.length === 0) {
    errors.push({ code: 'MAKEUP_WITHOUT_FINAL', componentId: makeups[0].id });
  }

  for (const c of components) {
    if (c.score !== null && !isPercent(c.score)) {
      errors.push({ code: 'INVALID_SCORE', componentId: c.id });
    }
    if (!isPercent(c.weight)) {
      errors.push({ code: 'INVALID_WEIGHT', componentId: c.id });
    }
  }

  return errors.length === 0 ? { ok: true } : { ok: false, errors };
}

/** Yalnızca değer hatası var mı? Hesap motoru bu durumda hesaplamaz. */
export function hasValueErrors(result: ValidationResult): boolean {
  return (
    !result.ok &&
    result.errors.some((e) => e.code === 'INVALID_SCORE' || e.code === 'INVALID_WEIGHT')
  );
}
