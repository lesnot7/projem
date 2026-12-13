/** Otomatik yedeklerin kalıcı saklandığı yer. Gerçek uygulaması expo-file-system kullanır. */
export interface BackupFileStore {
  /** Otomatik yedeği yazar. Yazılamazsa fırlatmalıdır (içe aktarma başlamaz). */
  saveAutoBackup(fileName: string, text: string): Promise<void>;
  /** En yeni `keep` otomatik yedek dışındakileri siler. */
  pruneAutoBackups(keep: number): Promise<void>;
}

/** Ada göre sıralama = zamana göre sıralama olacak şekilde: otomatik-yedek-<UTC zaman>.json */
export function autoBackupFileName(exportedAt: string): string {
  return `otomatik-yedek-${exportedAt.replace(/[:.]/g, '-')}.json`;
}

export const KEEP_AUTO_BACKUPS = 5;

export class AutoBackupError extends Error {
  constructor(cause: unknown) {
    const reason = cause instanceof Error ? cause.message : String(cause);
    super(`Mevcut verinin otomatik yedeği alınamadı, içe aktarma yapılmadı: ${reason}`);
    this.name = 'AutoBackupError';
  }
}
