import { parseNumber } from '../numbers/parseNumber';
import { isPercent } from '../numbers/ranges';
import { parseScoreInput } from './componentRules';
import type { ComponentKind } from './kind';

export interface ComponentFormValues {
  name: string;
  kind: ComponentKind;
  weight: string;
  score: string;
}

export type ComponentFormField = 'name' | 'weight' | 'score';
export type ComponentFormErrors = Partial<Record<ComponentFormField, string>>;

export interface ComponentFormInput {
  name: string;
  weight: number;
  score: number | null;
}

export type ComponentFormResult =
  | { ok: true; value: ComponentFormInput }
  | { ok: false; errors: ComponentFormErrors };

const SUGGESTED: Record<ComponentKind, string> = { regular: '', final: 'Final', makeup: 'Bütünleme' };

/** Türe göre önerilen ad (normal bileşen için öneri yok). */
export function suggestedName(kind: ComponentKind): string {
  return SUGGESTED[kind];
}

/**
 * Tür değişince ad alanının yeni değeri. Ad yalnızca boşsa ya da önceki türün otomatik önerisini
 * taşıyorsa güncellenir; kullanıcının elle yazdığı metin korunur.
 */
export function nextNameOnKindChange(name: string, prevKind: ComponentKind, nextKind: ComponentKind): string {
  const trimmed = name.trim();
  return trimmed === '' || trimmed === SUGGESTED[prevKind] ? SUGGESTED[nextKind] : name;
}

/** Makeup ağırlık taşımaz: alan gizlenir, kayıtta her zaman 0'dır. */
export function hasWeightField(kind: ComponentKind): boolean {
  return kind !== 'makeup';
}

/** Form metinlerini doğrular ve kayıt değerine çevirir (ondalık virgül kabul). */
export function validateComponentForm(values: ComponentFormValues): ComponentFormResult {
  const errors: ComponentFormErrors = {};
  const name = values.name.trim();
  if (name === '') errors.name = 'Ad boş olamaz.';

  let weight = 0;
  if (hasWeightField(values.kind)) {
    const parsed = parseNumber(values.weight);
    if (values.weight.trim() === '') errors.weight = 'Ağırlık gerekli.';
    else if (!isPercent(parsed)) errors.weight = 'Ağırlık 0 ile 100 arasında olmalıdır.';
    else weight = parsed;
  }

  const score = parseScoreInput(values.score);
  if (!score.ok) errors.score = 'Not 0 ile 100 arasında olmalıdır (boş bırakılabilir).';

  if (Object.keys(errors).length > 0 || !score.ok) return { ok: false, errors };
  return { ok: true, value: { name, weight, score: score.value } };
}
