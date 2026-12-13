import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Alert, type AlertButton } from 'react-native';

import type { BackupService } from '@/data/backup';
import { BackupProvider } from '../BackupProvider';
import { BackupScreen } from '../BackupScreen';
import type { BackupIO } from '../backupIO';

const none = { added: 0, updated: 0, skipped: 0 };
const result = {
  courses: { ...none, added: 2 }, gradeComponents: { ...none, updated: 1 }, absences: none,
  focusSessions: none, settings: { ...none, skipped: 3 },
};

function setup() {
  const service: jest.Mocked<BackupService> = {
    createExport: jest.fn().mockResolvedValue({ fileName: 'yedek.json', text: '{}' }),
    restoreFromText: jest.fn().mockResolvedValue({ ok: true, result }),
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

  it('dışa aktarma: yedeği paylaşır ve başarı mesajı gösterir', async () => {
    const { io, button, view } = setup();
    await view;
    await fireEvent.press(button('Yedeği dışa aktar'));

    expect(await screen.findByText('Yedek dışa aktarıldı.')).toBeTruthy();
    expect(io.shareBackup).toHaveBeenCalledWith('yedek.json', '{}');
  });

  it('geri yükleme: önce onay ister (birleştirme + otomatik yedek bilgisi); İptal hiçbir şey yapmaz', async () => {
    const { io, service, alert, alertButtons, button, view } = setup();
    await view;
    await fireEvent.press(button('Yedekten geri yükle'));

    expect(alert).toHaveBeenCalledWith(
      'Yedekten geri yükle',
      expect.stringMatching(/birleştirilir.*hiçbir kayıt silinmez.*otomatik yedeği alınır/s),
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
    await act(async () => { alertButtons().find((b) => b.text === 'Dosya seç')?.onPress?.(); });

    expect(
      await screen.findByText('Geri yükleme tamamlandı: 2 eklendi, 1 güncellendi, 3 değişmedi.'),
    ).toBeTruthy();
    expect(io.pickBackupText).toHaveBeenCalledTimes(1);
    expect(service.restoreFromText).toHaveBeenCalledWith('{}');
  });

  it('dosya seçimi iptal edilirse mesaj göstermez', async () => {
    const { io, alertButtons, button, view } = setup();
    io.pickBackupText.mockResolvedValue(null);
    await view;
    await fireEvent.press(button('Yedekten geri yükle'));
    await act(async () => { alertButtons().find((b) => b.text === 'Dosya seç')?.onPress?.(); });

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
    await act(async () => { alertButtons().find((b) => b.text === 'Dosya seç')?.onPress?.(); });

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
    expect(screen.getByText('Yedek dışa aktarıldı.')).toBeTruthy();
  });
});
