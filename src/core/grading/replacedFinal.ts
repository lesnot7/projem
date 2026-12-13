import { resolveComponents } from './average';
import type { GradingComponent } from './types';

/**
 * Bütünleme notu girilmişse hesapta Final'in yerine geçen bütünlemenin gölgelediği Final'in `id`'si;
 * yoksa `null`. Motorla aynı çözümü kullanır (yinelenen türde en güncel satır, final'siz bütünleme yok
 * sayılır), böylece ekran hesabın dışında kalan Final'i motorla birebir aynı koşulda belirler.
 */
export function replacedFinalId(components: readonly GradingComponent[]): string | null {
  const { final, makeup } = resolveComponents(components);
  return final !== null && makeup !== null && makeup.score !== null ? final.id : null;
}
