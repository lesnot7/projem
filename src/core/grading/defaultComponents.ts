import type { ComponentKind } from './kind';

export interface DefaultComponent {
  name: string;
  kind: ComponentKind;
  weight: number;
  score: null;
}

/** Yeni derse otomatik eklenen başlangıç şablonu: Vize %40 + Final %60 (toplam 100). */
export const DEFAULT_COMPONENTS: readonly DefaultComponent[] = [
  { name: 'Vize', kind: 'regular', weight: 40, score: null },
  { name: 'Final', kind: 'final', weight: 60, score: null },
];

const NEW_NAMES: Record<ComponentKind, string> = {
  regular: 'Sınav',
  final: 'Final',
  makeup: 'Bütünleme',
};

/** `+ Sınav ekle` ile eklenen boş satırın varsayılan adı (kullanıcı sonra düzenler). */
export function defaultNewName(kind: ComponentKind): string {
  return NEW_NAMES[kind];
}
