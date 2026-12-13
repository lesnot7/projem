import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { AccessibilityInfo, Alert, type AlertButton } from 'react-native';

import type { BackupService } from '@/data/backup';
import { BackupProvider } from '../BackupProvider';
import { BackupScreen } from '../BackupScreen';
import type { BackupIO } from '../backupIO';

jest.mock('expo-router', () => jest.requireActual('../../shared/testUtils/mockExpoRouter').createExpoRouterMock());
const { __navigation: navigation } = jest.requireMock('expo-router');

const none = { added: 0, updated: 0, unchanged: 0, keptLocal: 0, hidden: 0 };
const result = {
  courses: { ...none, added: 2 }, gradeComponents: { ...none, updated: 1 }, absences: none,
  focusSessions: none, settings: { ...none, unchanged: 3 },
};

function setup(lastExportedAt: string | null = null, autos: { fileName: string; sizeBytes: number }[] = []) {
  const service: jest.Mocked<BackupService> = {
    createExport: jest.fn().mockResolvedValue({ fileName: 'yedek.json', text: '{}' }),
    restoreFromText: jest.fn().mockResolvedValue({ ok: true, result }),
    getLastExportedAt: jest.fn().mockResolvedValue(lastExportedAt),
    markExported: jest.fn().mockResolvedValue(undefined),
    listAutoBackups: jest.fn().mockResolvedValue(autos),
    readAutoBackup: jest.fn().mockResolvedValue('{"x":1}'),
    restoreAutoBackup: jest.fn().mockResolvedValue({ ok: true, result }),
  };
  const io: jest.Mocked<BackupIO> = {
    shareBackup: jest.fn().mockResolvedValue(undefined),
    pickBackupText: jest.fn().mockResolvedValue('{}'),
  };
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const view = render(
    <BackupProvider service={service} io={io}>
      <BackupScreen />
    </BackupProvider>,
  );
  const button = (name: string, disabled?: boolean) => screen.getByRole('button', { name, disabled });
  const alertButtons = (): AlertButton[] => alert.mock.calls[alert.mock.calls.length - 1][2] ?? [];
  return { service, io, alert, view, button, alertButtons };
}

afterEach(() => jest.restoreAllMocks());

describe('BackupScreen', () => {
  it('açıklamayı ve iki butonu gösterir', async () => {
    const { button, view } = setup();
    await view;
    expect(screen.getByText(/yalnızca bu cihazda tutulur/)).toBeTruthy();
    expect(button('Yedeği dışa aktar')).toBeTruthy();
    expect(button('Yedekten geri yükle')).toBeTruthy();
  });

  it('hiç yedek alınmadıysa bunu söyler', async () => {
    await setup().view;
    expect(await screen.findByText('Henüz yedek alınmadı.')).toBeTruthy();
  });

  it('kayıtlı zaman varsa göreli metin gösterir', async () => {
    await setup(new Date(Date.now() - 3 * 86_400_000).toISOString()).view;
    expect(await screen.findByText('Son yedek: 3 gün önce')).toBeTruthy();
  });

  it('dışa aktarma: yedeği paylaşır ve başarı mesajı gösterir', async () => {
    const { io, button, view } = setup();
    await view;
    await fireEvent.press(button('Yedeği dışa aktar'));

    expect(await screen.findByText('Yedek paylaşıma hazırlandı.')).toBeTruthy();
    expect(io.shareBackup).toHaveBeenCalledWith('yedek.json', '{}');
  });

  it('geri yükleme: önce onay ister (birleştirme + otomatik yedek bilgisi); İptal hiçbir şey yapmaz', async () => {
    const { io, service, alert, alertButtons, button, view } = setup();
    await view;
    await fireEvent.press(button('Yedekten geri yükle'));

    expect(alert).toHaveBeenCalledWith(
      'Yedekten geri yükle',
      expect.stringMatching(/birleştirilir.*hiçbir kayıt silinmez.*gizlenir.*otomatik yedeği alınır/s),
      expect.any(Array),
    );
    expect(io.pickBackupText).not.toHaveBeenCalled(); // onay gelmeden dosya seçici açılmaz

    expect(alertButtons().find((b) => b.text === 'İptal')?.onPress).toBeUndefined();
    expect(service.restoreFromText).not.toHaveBeenCalled();
  });

  it('onaylanınca dosyayı seçer, geri yükler ve özeti gösterir', async () => {
    const { io, service, alertButtons, button, view } = setup();
    await view;
    await fireEvent.press(button('Yedekten geri yükle'));
    await act(async () => { alertButtons().find((b) => b.text === 'Birleştir')?.onPress?.(); });

    expect(
      await screen.findByText('Geri yükleme tamamlandı: 2 eklendi, 1 güncellendi, 3 zaten aynı.'),
    ).toBeTruthy();
    expect(screen.queryByText(/yedekle ezilmedi/)).toBeNull();
    expect(io.pickBackupText).toHaveBeenCalledTimes(1);
    expect(service.restoreFromText).toHaveBeenCalledWith('{}', 'merge');
  });

  it('yerel kayıt korunduysa özetle birlikte olgusal ipucu gösterir', async () => {
    const { service, alertButtons, button, view } = setup();
    service.restoreFromText.mockResolvedValue({
      ok: true, result: { ...result, settings: { ...none, keptLocal: 4 } },
    });
    await view;
    await fireEvent.press(button('Yedekten geri yükle'));
    await act(async () => { alertButtons().find((b) => b.text === 'Birleştir')?.onPress?.(); });

    expect(await screen.findByText(/4 yerelde daha yeni olduğu için korundu\./)).toBeTruthy();
    expect(screen.getByText(/Yerelde daha yeni olan 4 kayıt yedekle ezilmedi/)).toBeTruthy();
  });

  it('üç seçenek sunar: İptal, Birleştir, Yedeğin haline döndür (yıkıcı stil)', async () => {
    const { alertButtons, button, view } = setup();
    await view;
    await fireEvent.press(button('Yedekten geri yükle'));
    const buttons = alertButtons();
    expect(buttons.map((b) => b.text)).toEqual(['İptal', 'Birleştir', 'Yedeğin haline döndür']);
    expect(buttons[2].style).toBe('destructive');
  });

  it('Yedeğin haline döndür: restore modunda geri yükler ve gizlenenleri özette gösterir', async () => {
    const { service, alertButtons, button, view } = setup();
    service.restoreFromText.mockResolvedValue({
      ok: true, result: { ...result, courses: { ...none, hidden: 2 } },
    });
    await view;
    await fireEvent.press(button('Yedekten geri yükle'));
    await act(async () => { alertButtons().find((b) => b.text === 'Yedeğin haline döndür')?.onPress?.(); });

    expect(await screen.findByText(/2 yedekte olmadığı için gizlendi\./)).toBeTruthy();
    expect(service.restoreFromText).toHaveBeenCalledWith('{}', 'restore');
  });

  it('dosya seçimi iptal edilirse mesaj göstermez', async () => {
    const { io, alertButtons, button, view } = setup();
    io.pickBackupText.mockResolvedValue(null);
    await view;
    await fireEvent.press(button('Yedekten geri yükle'));
    await act(async () => { alertButtons().find((b) => b.text === 'Birleştir')?.onPress?.(); });

    expect(screen.queryByText(/Geri yükleme tamamlandı/)).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('geçersiz yedekte açıklayıcı hata gösterir', async () => {
    const { service, alertButtons, button, view } = setup();
    service.restoreFromText.mockResolvedValue({
      ok: false, error: { code: 'future-version', message: 'Bu yedek uygulamanın daha yeni bir sürümünden.' },
    });
    await view;
    await fireEvent.press(button('Yedekten geri yükle'));
    await act(async () => { alertButtons().find((b) => b.text === 'Birleştir')?.onPress?.(); });

    expect(await screen.findByRole('alert')).toHaveTextContent(/daha yeni bir sürümünden/);
  });

  it('işlem sürerken iki buton da kilitlenir ve ilerleme metni görünür', async () => {
    const { io, button, view } = setup();
    let finish!: () => void;
    io.shareBackup.mockReturnValue(new Promise<void>((r) => (finish = r)));
    await view;
    await fireEvent.press(button('Yedeği dışa aktar'));

    expect(await screen.findByText('Yedek hazırlanıyor…')).toBeTruthy();
    expect(button('Yedeği dışa aktar', true)).toBeTruthy();
    expect(button('Yedekten geri yükle', true)).toBeTruthy();

    await act(async () => finish());
    await waitFor(() => expect(button('Yedeği dışa aktar', false)).toBeTruthy());
    expect(screen.getByText('Yedek paylaşıma hazırlandı.')).toBeTruthy();
  });

  it('durum değişimlerini ekran okuyucuya duyurur (ilerleme → sonuç, hata)', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
    announce.mockClear(); // RN jest kurulumu çağrıları testler arasında biriktirir
    const { io, service, button, alertButtons, view } = setup();
    await view;
    expect(announce).not.toHaveBeenCalled(); // idle: sessiz

    await fireEvent.press(button('Yedeği dışa aktar'));
    await screen.findByText('Yedek paylaşıma hazırlandı.');
    expect(announce).toHaveBeenCalledWith('Yedek hazırlanıyor…');
    expect(announce).toHaveBeenLastCalledWith('Yedek paylaşıma hazırlandı.');

    io.pickBackupText.mockRejectedValue(new Error('Yedek dosyası çok büyük; geçerli bir yedek olmayabilir.'));
    await fireEvent.press(button('Yedekten geri yükle'));
    await act(async () => { alertButtons().find((b) => b.text === 'Birleştir')?.onPress?.(); });
    await screen.findByRole('alert');
    expect(announce).toHaveBeenLastCalledWith('Yedek dosyası çok büyük; geçerli bir yedek olmayabilir.');
    expect(service.restoreFromText).not.toHaveBeenCalled();
  });

  it('işlem sürerken çıkış engeli kayıtlıdır, bitince kaldırılır', async () => {
    const unsubscribe = jest.fn();
    navigation.addListener.mockClear();
    navigation.addListener.mockReturnValue(unsubscribe);
    const { io, button, view } = setup();
    let finish!: () => void;
    io.shareBackup.mockReturnValue(new Promise<void>((r) => (finish = r)));
    await view;
    expect(navigation.addListener).not.toHaveBeenCalled();

    await fireEvent.press(button('Yedeği dışa aktar'));
    await screen.findByText('Yedek hazırlanıyor…');
    expect(navigation.addListener).toHaveBeenCalledWith('beforeRemove', expect.any(Function));

    await act(async () => finish());
    await waitFor(() => expect(unsubscribe).toHaveBeenCalled());
  });
});

describe('BackupScreen: otomatik yedekler', () => {
  const A = { fileName: 'otomatik-yedek-2026-06-01T08-00-00-000Z.json', sizeBytes: 12_700 };

  it('liste boşken boş durum mesajı gösterir', async () => {
    await setup().view;
    expect(await screen.findByText(/Henüz otomatik yedek yok/)).toBeTruthy();
  });

  it('listeler, onay penceresinden sonra seçilen otomatik yedeği geri yükler ve sonucu gösterir', async () => {
    const { service, alert, alertButtons, view } = setup(null, [A]);
    await view;
    await fireEvent.press(await screen.findByRole('button', { name: /otomatik yedeğini geri yükle/ }));
    expect(alert.mock.calls[0][1]).toContain('Mevcut verilerin üzerine yazılabilir');
    expect(service.restoreAutoBackup).not.toHaveBeenCalled(); // onaydan önce çağrılmaz

    await act(async () => alertButtons().find((b) => b.text === 'Yedeğin haline döndür')?.onPress?.());
    expect(service.restoreAutoBackup).toHaveBeenCalledWith(A.fileName, 'restore');
    expect(await screen.findByText(/Geri yükleme tamamlandı/)).toBeTruthy();
    expect(service.listAutoBackups.mock.calls.length).toBeGreaterThan(1); // liste yenilendi
  });

  it('onayda İptal hiçbir şey yapmaz; Paylaş otomatik yedeği paylaşır', async () => {
    const { service, io, alertButtons, view } = setup(null, [A]);
    await view;
    await fireEvent.press(await screen.findByRole('button', { name: /otomatik yedeğini geri yükle/ }));
    await act(async () => alertButtons().find((b) => b.style === 'cancel')?.onPress?.());
    expect(service.restoreAutoBackup).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: /otomatik yedeğini paylaş/ }));
    await waitFor(() => expect(io.shareBackup).toHaveBeenCalledWith(A.fileName, '{"x":1}'));
  });
});
