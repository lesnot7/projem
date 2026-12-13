import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { createBackupService, type BackupService } from '@/data/backup';
import { importDeps, seededDb } from '@/data/backup/testUtils/backupTestKit';
import { createTestDb } from '@/data/repositories/testUtils/testDb';
import { BackupProvider, useBackupContext } from '../BackupProvider';
import type { BackupIO } from '../backupIO';
import { useBackup } from '../useBackup';

const emptyResult = { added: 0, updated: 0, unchanged: 0, keptLocal: 0, hidden: 0 };
const okResult = {
  courses: { ...emptyResult, added: 2 }, gradeComponents: emptyResult, absences: emptyResult,
  focusSessions: emptyResult, settings: emptyResult,
};

function fakes() {
  const service: jest.Mocked<BackupService> = {
    createExport: jest.fn().mockResolvedValue({ fileName: 'yedek.json', text: '{"x":1}' }),
    restoreFromText: jest.fn().mockResolvedValue({ ok: true, result: okResult }),
    getLastExportedAt: jest.fn().mockResolvedValue(null),
    markExported: jest.fn().mockResolvedValue(undefined),
    listAutoBackups: jest.fn().mockResolvedValue([]),
    readAutoBackup: jest.fn().mockResolvedValue('{"x":1}'),
    restoreAutoBackup: jest.fn().mockResolvedValue({ ok: true, result: okResult }),
  };
  const io: jest.Mocked<BackupIO> = {
    shareBackup: jest.fn().mockResolvedValue(undefined),
    pickBackupText: jest.fn().mockResolvedValue('{"x":1}'),
  };
  const wrapper = ({ children }: { children: ReactNode }) => (
    <BackupProvider service={service} io={io}>{children}</BackupProvider>
  );
  return { service, io, wrapper };
}

const deferred = <T,>() => {
  let resolve!: (v: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
};

describe('useBackup: dışa aktarma', () => {
  it('yedeği oluşturup paylaşır; işlem sürerken busy olur', async () => {
    const { service, io, wrapper } = fakes();
    const gate = deferred<void>();
    io.shareBackup.mockReturnValue(gate.promise);
    const { result } = await renderHook(() => useBackup(), { wrapper });

    let run!: Promise<void>;
    await act(async () => { run = result.current.exportNow(); });
    expect(result.current.status).toEqual({ kind: 'busy', action: 'export' });
    expect(result.current.busy).toBe(true);

    await act(async () => { gate.resolve(); await run; });
    expect(io.shareBackup).toHaveBeenCalledWith('yedek.json', '{"x":1}');
    expect(service.createExport).toHaveBeenCalledTimes(1);
    expect(result.current.status).toEqual({ kind: 'exported' });
    expect(result.current.busy).toBe(false);
  });

  it('hata olursa mesajı status.error içinde verir ve tekrar denenebilir', async () => {
    const { io, wrapper } = fakes();
    io.shareBackup.mockRejectedValueOnce(new Error('paylaşım yok'));
    const { result } = await renderHook(() => useBackup(), { wrapper });

    await act(async () => { await result.current.exportNow(); });
    expect(result.current.status).toEqual({ kind: 'error', message: 'paylaşım yok' });

    await act(async () => { await result.current.exportNow(); });
    expect(result.current.status).toEqual({ kind: 'exported' });
  });
});

describe('useBackup: geri yükleme', () => {
  it('seçilen metni servise verir ve sonucu döner', async () => {
    const { service, wrapper } = fakes();
    const { result } = await renderHook(() => useBackup(), { wrapper });
    await act(async () => { await result.current.pickAndImport(); });

    expect(service.restoreFromText).toHaveBeenCalledWith('{"x":1}', 'merge');
    expect(result.current.status).toEqual({ kind: 'imported', result: okResult });
  });

  it('restore modunu servise iletir', async () => {
    const { service, wrapper } = fakes();
    const { result } = await renderHook(() => useBackup(), { wrapper });
    await act(async () => { await result.current.pickAndImport('restore'); });

    expect(service.restoreFromText).toHaveBeenCalledWith('{"x":1}', 'restore');
  });

  it('kullanıcı seçimden vazgeçerse hiçbir şey yazılmaz, idle olur', async () => {
    const { service, io, wrapper } = fakes();
    io.pickBackupText.mockResolvedValue(null);
    const { result } = await renderHook(() => useBackup(), { wrapper });
    await act(async () => { await result.current.pickAndImport(); });

    expect(service.restoreFromText).not.toHaveBeenCalled();
    expect(result.current.status).toEqual({ kind: 'idle' });
  });

  it('geçersiz yedekte servis mesajını gösterir', async () => {
    const { service, wrapper } = fakes();
    service.restoreFromText.mockResolvedValue({
      ok: false, error: { code: 'future-version', message: 'Bu yedek daha yeni bir sürümden.' },
    });
    const { result } = await renderHook(() => useBackup(), { wrapper });
    await act(async () => { await result.current.pickAndImport(); });
    expect(result.current.status).toEqual({ kind: 'error', message: 'Bu yedek daha yeni bir sürümden.' });
  });

  it('servis veya seçici hata fırlatırsa error olur', async () => {
    const { service, io, wrapper } = fakes();
    const { result } = await renderHook(() => useBackup(), { wrapper });

    service.restoreFromText.mockRejectedValueOnce(new Error('otomatik yedek alınamadı'));
    await act(async () => { await result.current.pickAndImport(); });
    expect(result.current.status).toEqual({ kind: 'error', message: 'otomatik yedek alınamadı' });

    io.pickBackupText.mockRejectedValueOnce(new Error('dosya okunamadı'));
    await act(async () => { await result.current.pickAndImport(); });
    expect(result.current.status).toEqual({ kind: 'error', message: 'dosya okunamadı' });
  });

  it('çift dokunuş: çalışırken ikinci çağrı yok sayılır', async () => {
    const { io, service, wrapper } = fakes();
    const gate = deferred<string | null>();
    io.pickBackupText.mockReturnValue(gate.promise);
    const { result } = await renderHook(() => useBackup(), { wrapper });

    await act(async () => {
      const first = result.current.pickAndImport();
      await result.current.pickAndImport(); // yok sayılmalı
      gate.resolve('{"x":1}');
      await first;
    });
    expect(io.pickBackupText).toHaveBeenCalledTimes(1);
    expect(service.restoreFromText).toHaveBeenCalledTimes(1);
  });

  it('dışa aktarma sürerken başlatılan geri yükleme yok sayılır', async () => {
    const { io, wrapper } = fakes();
    const gate = deferred<void>();
    io.shareBackup.mockReturnValue(gate.promise);
    const { result } = await renderHook(() => useBackup(), { wrapper });

    await act(async () => {
      const exporting = result.current.exportNow();
      await result.current.pickAndImport();
      gate.resolve();
      await exporting;
    });
    expect(io.pickBackupText).not.toHaveBeenCalled();
  });
});

describe('useBackup: gerçek servis + gerçek veritabanı', () => {
  it('A cihazından paylaşılan dosya, B cihazına birebir geri yüklenir', async () => {
    const source = await seededDb('a');
    let shared = '';
    const sourceIO: BackupIO = {
      shareBackup: async (_name, text) => { shared = text; },
      pickBackupText: async () => null,
    };
    const exporter = await renderHook(() => useBackup(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <BackupProvider service={createBackupService(source.db, importDeps())} io={sourceIO}>
          {children}
        </BackupProvider>
      ),
    });
    await act(async () => { await exporter.result.current.exportNow(); });
    expect(exporter.result.current.status).toEqual({ kind: 'exported' });

    const target = await createTestDb();
    const targetService = createBackupService(target, importDeps());
    const importer = await renderHook(() => useBackup(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <BackupProvider
          service={targetService}
          io={{ shareBackup: async () => {}, pickBackupText: async () => shared }}
        >
          {children}
        </BackupProvider>
      ),
    });
    await act(async () => { await importer.result.current.pickAndImport(); });

    await waitFor(() => expect(importer.result.current.status.kind).toBe('imported'));
    expect((await targetService.createExport()).text).toBe(shared);
  });
});

describe('useBackupContext', () => {
  it('Provider dışında anlamlı hata fırlatır', async () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(renderHook(() => useBackupContext())).rejects.toThrow(/BackupProvider/);
    spy.mockRestore();
  });
});

describe('useBackup: son yedek bilgisi', () => {
  it('açılışta kayıtlı zamanı yükler', async () => {
    const { service, wrapper } = fakes();
    service.getLastExportedAt.mockResolvedValue('2026-06-01T10:00:00.000Z');
    const { result } = await renderHook(() => useBackup(), { wrapper });
    await waitFor(() => expect(result.current.lastExportedAt).toBe('2026-06-01T10:00:00.000Z'));
  });

  it('paylaşım penceresi kapanınca yazar ve günceller', async () => {
    const { service, wrapper } = fakes();
    const { result } = await renderHook(() => useBackup(), { wrapper });
    expect(result.current.lastExportedAt).toBeNull();
    service.getLastExportedAt.mockResolvedValue('2026-06-02T09:00:00.000Z');

    await act(async () => { await result.current.exportNow(); });
    expect(service.markExported).toHaveBeenCalledTimes(1);
    expect(result.current.lastExportedAt).toBe('2026-06-02T09:00:00.000Z');
  });

  it('paylaşım hata verirse yazılmaz', async () => {
    const { service, io, wrapper } = fakes();
    io.shareBackup.mockRejectedValueOnce(new Error('paylaşım yok'));
    const { result } = await renderHook(() => useBackup(), { wrapper });
    await act(async () => { await result.current.exportNow(); });
    expect(service.markExported).not.toHaveBeenCalled();
    expect(result.current.lastExportedAt).toBeNull();
  });

  it('yazma hatası dışa aktarmayı başarısız saymaz', async () => {
    const { service, wrapper } = fakes();
    service.markExported.mockRejectedValue(new Error('disk'));
    const { result } = await renderHook(() => useBackup(), { wrapper });
    await act(async () => { await result.current.exportNow(); });
    expect(result.current.status).toEqual({ kind: 'exported' });
  });

  it('içe aktarma son yedek zamanını yazmaz (otomatik yedekler sayılmaz)', async () => {
    const { service, wrapper } = fakes();
    const { result } = await renderHook(() => useBackup(), { wrapper });
    await act(async () => { await result.current.pickAndImport(); });
    expect(service.markExported).not.toHaveBeenCalled();
  });
});

describe('useBackup: otomatik yedekler', () => {
  const NAME = 'otomatik-yedek-2026-06-01T08-00-00-000Z.json';
  const entries = [{ fileName: NAME, sizeBytes: 100 }];

  it('açılışta listeyi yükler', async () => {
    const { service, wrapper } = fakes();
    service.listAutoBackups.mockResolvedValue(entries);
    const { result } = await renderHook(() => useBackup(), { wrapper });
    await waitFor(() => expect(result.current.autoBackups).toEqual(entries));
  });

  it('liste okunamazsa boş kalır, hata göstermez', async () => {
    const { service, wrapper } = fakes();
    service.listAutoBackups.mockRejectedValue(new Error('okunamadı'));
    const { result } = await renderHook(() => useBackup(), { wrapper });
    await waitFor(() => expect(service.listAutoBackups).toHaveBeenCalled());
    expect(result.current.autoBackups).toEqual([]);
    expect(result.current.status).toEqual({ kind: 'idle' });
  });

  it('restoreAuto seçilen dosyayı ve modu iletir; sonra liste yenilenir', async () => {
    const { service, wrapper } = fakes();
    service.listAutoBackups.mockResolvedValueOnce([]).mockResolvedValue(entries);
    const { result } = await renderHook(() => useBackup(), { wrapper });
    await waitFor(() => expect(service.listAutoBackups).toHaveBeenCalledTimes(1));

    await act(async () => { await result.current.restoreAuto(NAME, 'restore'); });
    expect(service.restoreAutoBackup).toHaveBeenCalledWith(NAME, 'restore');
    expect(result.current.status).toEqual({ kind: 'imported', result: okResult });
    expect(result.current.autoBackups).toEqual(entries); // geri yükleme yeni otomatik yedek üretmiş olabilir
  });

  it('restoreAuto: bozuk dosya hata durumu verir', async () => {
    const { service, wrapper } = fakes();
    service.restoreAutoBackup.mockResolvedValue({ ok: false, error: { code: 'invalid-json', message: 'Bozuk yedek.' } });
    const { result } = await renderHook(() => useBackup(), { wrapper });
    await act(async () => { await result.current.restoreAuto(NAME); });
    expect(result.current.status).toEqual({ kind: 'error', message: 'Bozuk yedek.' });
  });

  it('shareAuto otomatik yedeği paylaşır ve "son yedek" zamanını değiştirmez', async () => {
    const { service, io, wrapper } = fakes();
    service.readAutoBackup.mockResolvedValue('{"a":1}');
    const { result } = await renderHook(() => useBackup(), { wrapper });
    await act(async () => { await result.current.shareAuto(NAME); });
    expect(io.shareBackup).toHaveBeenCalledWith(NAME, '{"a":1}');
    expect(service.markExported).not.toHaveBeenCalled();
    expect(result.current.status).toEqual({ kind: 'exported' });
  });

  it('işlem sürerken ikinci geri yükleme yok sayılır', async () => {
    const { service, wrapper } = fakes();
    const gate = deferred<{ ok: true; result: typeof okResult }>();
    service.restoreAutoBackup.mockReturnValue(gate.promise);
    const { result } = await renderHook(() => useBackup(), { wrapper });
    let first!: Promise<void>;
    await act(async () => { first = result.current.restoreAuto(NAME); });
    await act(async () => { await result.current.restoreAuto(NAME); });
    expect(service.restoreAutoBackup).toHaveBeenCalledTimes(1);
    await act(async () => { gate.resolve({ ok: true, result: okResult }); await first; });
  });
});
