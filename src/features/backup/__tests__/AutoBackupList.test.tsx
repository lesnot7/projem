import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Alert, type AlertButton } from 'react-native';

import { AutoBackupList } from '../AutoBackupList';

const OLD = { fileName: 'otomatik-yedek-2026-05-01T08-00-00-000Z.json', sizeBytes: 512 };
const NEW = { fileName: 'otomatik-yedek-2026-06-01T08-00-00-000Z.json', sizeBytes: 12_700 };

function setup(entries = [OLD, NEW], busy = false) {
  const onRestore = jest.fn();
  const onShare = jest.fn();
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  const view = render(
    <AutoBackupList entries={entries} busy={busy} onRestore={onRestore} onShare={onShare} utcOffsetMinutes={180} />,
  );
  const buttons = (): AlertButton[] => alert.mock.calls[alert.mock.calls.length - 1][2] ?? [];
  return { onRestore, onShare, alert, view, buttons };
}

afterEach(() => jest.restoreAllMocks());

describe('AutoBackupList', () => {
  it('boşken boş durum mesajı gösterir', async () => {
    await setup([]).view;
    expect(screen.getByText(/Henüz otomatik yedek yok/)).toBeTruthy();
  });

  it('en yeniden en eskiye sıralar; yerel tarih ve boyut gösterir', async () => {
    await setup([OLD, NEW]).view; // giriş sırası karışık olsa da
    const names = screen.getAllByText(/\d{2}\.\d{2}\.\d{4} \d{2}:\d{2} · /).map((n) => n.props.children.join(''));
    expect(names).toEqual(['01.06.2026 11:00 · 12,4 KB', '01.05.2026 11:00 · 512 bayt']);
  });

  it('geri yüklemeden önce üzerine yazma uyarısı çıkar; seçilen mod iletilir', async () => {
    const { alert, buttons, onRestore, view } = setup([NEW]);
    await view;
    await fireEvent.press(screen.getByRole('button', { name: '01.06.2026 11:00 otomatik yedeğini geri yükle' }));
    expect(alert.mock.calls[0][1]).toContain('Mevcut verilerin üzerine yazılabilir');
    expect(onRestore).not.toHaveBeenCalled();
    expect(buttons().map((b) => b.text)).toEqual(['İptal', 'Birleştir', 'Yedeğin haline döndür']);

    await act(async () => buttons()[1].onPress?.());
    expect(onRestore).toHaveBeenLastCalledWith(NEW.fileName, 'merge');
    await act(async () => buttons()[2].onPress?.());
    expect(onRestore).toHaveBeenLastCalledWith(NEW.fileName, 'restore');
    expect(onRestore).toHaveBeenCalledTimes(2);
  });

  it('İptal geri yüklemez', async () => {
    const { buttons, onRestore, view } = setup([NEW]);
    await view;
    await fireEvent.press(screen.getByRole('button', { name: /geri yükle/ }));
    await act(async () => buttons()[0].onPress?.());
    expect(onRestore).not.toHaveBeenCalled();
  });

  it('Paylaş doğru dosyayı iletir', async () => {
    const { onShare, view } = setup([OLD, NEW]);
    await view;
    await fireEvent.press(screen.getByRole('button', { name: '01.05.2026 11:00 otomatik yedeğini paylaş' }));
    expect(onShare).toHaveBeenCalledWith(OLD.fileName);
  });

  it('işlem sürerken (busy) düğmeler kapalıdır', async () => {
    const { alert, view } = setup([NEW], true);
    await view;
    const restore = screen.getByRole('button', { name: /geri yükle/ });
    expect(restore.props.accessibilityState.disabled).toBe(true);
    await fireEvent.press(restore);
    expect(alert).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /paylaş/ }).props.accessibilityState.disabled).toBe(true);
  });
});
