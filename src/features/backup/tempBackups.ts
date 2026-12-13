const TEMP_BACKUP = /^ogrenci-yedek.*\.json$/;

/**
 * Önbellekteki eski paylaşım kopyaları: `ogrenci-yedek*.json` kalıbına uyan, `keep` dışındaki
 * adlar. Başka dosyalara dokunulmaz.
 */
export function staleBackupNames(names: readonly string[], keep: string): string[] {
  return names.filter((name) => TEMP_BACKUP.test(name) && name !== keep);
}
