import { importHint, summarizeImport } from './summarizeImport';
import type { BackupStatus } from './useBackup';

export const BUSY_TEXT = { export: 'Yedek hazırlanıyor…', import: 'Geri yükleniyor…' } as const;
export const EXPORTED_TEXT = 'Yedek paylaşıma hazırlandı.';
export const importedText = (result: Extract<BackupStatus, { kind: 'imported' }>['result']) =>
  `Geri yükleme tamamlandı: ${summarizeImport(result)}`;

/** Ekran okuyucuya okunacak metin; duyurulacak bir şey yoksa (`idle`) `null`. */
export function statusAnnouncement(status: BackupStatus): string | null {
  switch (status.kind) {
    case 'busy':
      return BUSY_TEXT[status.action];
    case 'exported':
      return EXPORTED_TEXT;
    case 'imported':
      return [importedText(status.result), importHint(status.result)].filter(Boolean).join(' ');
    case 'error':
      return status.message;
    default:
      return null;
  }
}
