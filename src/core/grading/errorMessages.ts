import type { ComponentErrorCode } from './validateComponents';

/** Repository'nin fırlattığı kural ihlali kodları: doğrulama kodları + değiştirilemez alanlar. */
export type ComponentRuleCode = ComponentErrorCode | 'KIND_IMMUTABLE' | 'COURSE_IMMUTABLE';

const MESSAGES: Record<ComponentRuleCode, string> = {
  DUPLICATE_FINAL: 'Bir derste en fazla bir Final bileşeni olabilir.',
  DUPLICATE_MAKEUP: 'Bir derste en fazla bir Bütünleme bileşeni olabilir.',
  MAKEUP_WITHOUT_FINAL: 'Bütünleme eklemek için önce dersin Final bileşenini ekleyin.',
  INVALID_SCORE: 'Not 0 ile 100 arasında olmalıdır.',
  INVALID_WEIGHT: 'Ağırlık 0 ile 100 arasında olmalıdır.',
  KIND_IMMUTABLE: 'Bileşen türü değiştirilemez.',
  COURSE_IMMUTABLE: 'Bileşen başka derse taşınamaz.',
};

/** Kullanıcıya gösterilecek açık Türkçe mesaj. */
export function componentErrorMessage(code: ComponentRuleCode): string {
  return MESSAGES[code];
}
