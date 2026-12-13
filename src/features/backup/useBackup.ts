import { useCallback, useRef, useState } from 'react';

import type { ImportResult } from '@/data/backup';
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
 * Geri yükleme onayı ekranın işidir (onaydan sonra `pickAndImport` çağrılır).
 */
export function useBackup() {
  const { service, io } = useBackupContext();
  const [status, setStatus] = useState<BackupStatus>({ kind: 'idle' });
  const running = useRef(false);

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
        return { kind: 'exported' };
      }),
    [run, service, io],
  );

  const pickAndImport = useCallback(
    () =>
      run('import', async () => {
        const text = await io.pickBackupText();
        if (text === null) return { kind: 'idle' }; // kullanıcı vazgeçti
        const outcome = await service.restoreFromText(text);
        return outcome.ok
          ? { kind: 'imported', result: outcome.result }
          : { kind: 'error', message: outcome.error.message };
      }),
    [run, service, io],
  );

  return { status, busy: status.kind === 'busy', exportNow, pickAndImport };
}
