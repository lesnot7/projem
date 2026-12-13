/** Yakalanan her değerden kullanıcıya gösterilecek metin: `Error` ise mesajı, değilse metne çevrilmişi. */
export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
