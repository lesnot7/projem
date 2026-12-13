/** Silme onayı metni; son Final silinirken bağlı Bütünleme notu da gideceği açıkça yazılır. */
export function deleteMessage(name: string, cascadesToMakeup: boolean): string {
  const label = name.trim() || 'Bu kayıt';
  return cascadesToMakeup
    ? `‘${label}’ silinecek. Ona bağlı Bütünleme sınavı ve notu da birlikte silinecek.`
    : `‘${label}’ silinecek.`;
}
