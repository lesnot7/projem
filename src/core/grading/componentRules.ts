import { isPercent } from '../numbers/ranges';
import { parseNumber } from '../numbers/parseNumber';
import type { ComponentKind } from './kind';

interface KindRef {
  id: string;
  kind: ComponentKind;
}

/**
 * Yeni bileşen eklerken hangi türler seçilebilir? `existing` = dersin aktif bileşenleri.
 * `final`: derste zaten varsa kapalı. `makeup`: final yoksa veya bütünleme zaten varsa kapalı.
 */
export function availableKinds(existing: readonly KindRef[]): Record<ComponentKind, boolean> {
  const hasFinal = existing.some((c) => c.kind === 'final');
  const hasMakeup = existing.some((c) => c.kind === 'makeup');
  return { regular: true, final: !hasFinal, makeup: hasFinal && !hasMakeup };
}

/**
 * `target` silinirse bağlı bütünleme de silinir mi? Repository ile aynı koşul: silinen bir
 * `final`, derste başka aktif `final` kalmıyor ve aktif `makeup` var.
 * (Merge'den kalan ikinci `final` varsa bütünleme yerinde kalır.)
 */
export function deleteCascadesToMakeup(target: KindRef, all: readonly KindRef[]): boolean {
  if (target.kind !== 'final') return false;
  const rest = all.filter((c) => c.id !== target.id);
  return !rest.some((c) => c.kind === 'final') && rest.some((c) => c.kind === 'makeup');
}

export type ScoreInput = { ok: true; value: number | null } | { ok: false };

/** Not alanı: boş → `null` (girilmedi), `0` → 0, ondalık virgül kabul; 0–100 dışı ya da sayı değil → hata. */
export function parseScoreInput(text: string): ScoreInput {
  if (text.trim() === '') return { ok: true, value: null };
  const value = parseNumber(text);
  return isPercent(value) ? { ok: true, value } : { ok: false };
}
