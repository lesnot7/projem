import type { ComponentKind } from '@/types/entities';

export type { ComponentKind };
export const COMPONENT_KINDS: readonly ComponentKind[] = ['regular', 'final', 'makeup'];

/**
 * Bileşen adı "Final" mi? Eski verilerde (migration 0002, yedek v1→v2) `kind` çıkarımı için.
 * Büyük/küçük harf ve baştaki/sondaki boşluk önemsizdir; Türkçe İ/ı/I harfleri `i` sayılır
 * (FİNAL, FINAL, Final, fınal). `toLocaleLowerCase('tr-TR')` motora bağlı olduğundan
 * (Hermes/ICU) kullanılmaz; harf eşlemesi elle yapılır. "Final Sınavı" gibi adlar eşleşmez.
 */
export function isFinalName(name: string): boolean {
  return name.normalize('NFC').trim().replace(/[İIı]/g, 'i').toLowerCase() === 'final';
}
