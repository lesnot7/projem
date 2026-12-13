import { useCallback, useEffect, useRef, useState } from 'react';

import { errorMessage } from '@/core/errors/errorMessage';
import type { AutoBackupEntry, ImportMode, ImportResult } from '@/data/backup';
import { useBackupContext } from './BackupProvider';

export type BackupStatus =
  | { kind: 'idle' }
  | { kind: 'busy'; action: 'export' | 'import' }
  | { kind: 'exported' }
  | { kind: 'imported'; result: ImportResult }
  | { kind: 'error'; message: string };

/**
 * Yedeği paylaşma ve yedekten geri yükleme. İşlem sürerken ikinci çağrı yok sayılır
 * (geri yükleme sırasında başka yazma/çift dokunuş olmasın); ekran `busy` ile kilitlenir.
 * Geri yükleme onayı ve mod seçimi ekranın işidir (onaydan sonra `pickAndImport(mode)` çağrılır).
 */
export function useBackup() {
  const { service, io } = useBackupContext();
  const [status, setStatus] = useState<BackupStatus>({ kind: 'idle' });
  const [lastExportedAt, setLastExportedAt] = useState<string | null>(null);
  const [autoBackups, setAutoBackups] = useState<AutoBackupEntry[]>([]);
  const running = useRef(false);

  /** Liste bilgi amaçlıdır: okunamazsa eski liste kalır. */
  const reloadAutoBackups = useCallback(
    () =>
      service
        .listAutoBackups()
        .then(setAutoBackups)
        .catch(() => undefined),
    [service],
  );

  // İlk yükleme: durum, asenkron sonuçla (promise zinciri) güncellenir.
  useEffect(() => {
    let alive = true;
    service
      .listAutoBackups()
      .then((list) => alive && setAutoBackups(list))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [service]);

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
        setStatus({ kind: 'error', message: errorMessage(e) });
      } finally {
        running.current = false;
      }
      // Geri yükleme (ve dışa aktarma) sonrası otomatik yedek listesi güncel kalsın.
      await reloadAutoBackups();
    },
    [reloadAutoBackups],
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

  /** Listeden seçilen otomatik yedeği geri yükler (onay ekranın işidir). */
  const restoreAuto = useCallback(
    (fileName: string, mode: ImportMode = 'merge') =>
      run('import', async () => {
        const outcome = await service.restoreAutoBackup(fileName, mode);
        return outcome.ok
          ? { kind: 'imported', result: outcome.result }
          : { kind: 'error', message: outcome.error.message };
      }),
    [run, service],
  );

  /** Otomatik yedeği paylaşır. "Son yedek" zamanını etkilemez (otomatik yedekler sayılmaz). */
  const shareAuto = useCallback(
    (fileName: string) =>
      run('export', async () => {
        await io.shareBackup(fileName, await service.readAutoBackup(fileName));
        return { kind: 'exported' };
      }),
    [run, service, io],
  );

  return {
    status,
    busy: status.kind === 'busy',
    lastExportedAt,
    autoBackups,
    exportNow,
    pickAndImport,
    restoreAuto,
    shareAuto,
  };
}
