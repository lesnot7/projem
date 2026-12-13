/** Dosya seçme/yazma/paylaşma işlemleri; gerçek uygulaması `expoBackupIO.ts` (cihazda doğrulanır). */
export interface BackupIO {
  /** Yedek metnini geçici dosyaya yazıp paylaşım penceresini açar; dosya hemen silinmez (alıcı sonradan okuyabilir), sonraki dışa aktarmada temizlenir. */
  shareBackup(fileName: string, text: string): Promise<void>;
  /** Sistem dosya seçicisini açar. Seçilen dosyanın metnini döner; kullanıcı vazgeçerse `null`. */
  pickBackupText(): Promise<string | null>;
}
