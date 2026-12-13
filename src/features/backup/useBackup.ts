import { useCallback, useEffect, useRef, useState } from 'react';

import type { ImportMode, ImportResult } from '@/data/backup';
import { useBackupContext } from './BackupProvider';

export type BackupStatus =
  | { kind: 'idle' }
  | { kind: 'busy'; action: 'export' | 'import' }
  | { kind: 'exported' }
  | { kind: 'imported'; result: ImportResult }
  | { kind: 'error'; message: string };

const messageOf = (e: unknown) => (e instanceof Error ? e.message : String(e));

/**
 * Yedeği paylaşma ve yedekten geri yükleme. İşlem sürerken ikinci çağrı yok sayılır
 * (geri yükleme sırasında başka yazma/çift dokunuş olmasın); ekran `busy` ile kilitlenir.
 * Geri yükleme onayı ve mod seçimi ekranın işidir (onaydan sonra `pickAndImport(mode)` çağrılır).
 */
export function useBackup() {
  const { service, io } = useBackupContext();
  const [status, setStatus] = useState<BackupStatus>({ kind: 'idle' });
  const [lastExportedAt, setLastExportedAt] = useState<string | null>(null);
  const running = useRef(false);

  useEffect(() => {
    let alive = true;
    service
      .getLastExportedAt()
      .then((at) => alive && setLastExportedAt(at))
      .catch(() => undefined); // bilgi amaçlı; okunamazsa "henüz yok" gösterilir
    return () => {
      alive = false;
    };
  }, [service]);

  const run = useCallback(
    async (action: 'export' | 'import', work: () => Promise<BackupStatus>) => {
      if (running.current) return;
      running.current = true;
      setStatus({ kind: 'busy', action });
      try {
        setStatus(await work());
      } catch (e) {
        setStatus({ kind: 'error', message: messageOf(e) });
      } finally {
        running.current = false;
      }
    },
    [],
  );

  const exportNow = useCallback(
    () =>
      run('export', async () => {
        const { fileName, text } = await service.createExport();
        await io.shareBackup(fileName, text);
        // Paylaşım penceresi kapandı: sayılır. Yazma hatası dışa aktarmayı başarısız yapmaz.
        try {
          await service.markExported();
          setLastExportedAt(await service.getLastExportedAt());
        } catch {
          // yok say
        }
        return { kind: 'exported' };
      }),
    [run, service, io],
  );

  const pickAndImport = useCallback(
    (mode: ImportMode = 'merge') =>
      run('import', async () => {
        const text = await io.pickBackupText();
        if (text === null) return { kind: 'idle' }; // kullanıcı vazgeçti
        const outcome = await service.restoreFromText(text, mode);
        return outcome.ok
          ? { kind: 'imported', result: outcome.result }
          : { kind: 'error', message: outcome.error.message };
      }),
    [run, service, io],
  );

  return { status, busy: status.kind === 'busy', lastExportedAt, exportNow, pickAndImport };
}
