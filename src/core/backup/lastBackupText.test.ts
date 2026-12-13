import { lastBackupText } from './lastBackupText';

const NOW = '2026-06-10T12:00:00.000Z';
const ago = (ms: number) => new Date(Date.parse(NOW) - ms).toISOString();
const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR;

describe('lastBackupText', () => {
  it.each([
    [0, 'Son yedek: az önce'],
    [59_999, 'Son yedek: az önce'],
    [MIN, 'Son yedek: 1 dakika önce'],
    [59 * MIN, 'Son yedek: 59 dakika önce'],
    [HOUR, 'Son yedek: 1 saat önce'],
    [23 * HOUR + 59 * MIN, 'Son yedek: 23 saat önce'],
    [DAY, 'Son yedek: 1 gün önce'],
    [3 * DAY, 'Son yedek: 3 gün önce'],
    [29 * DAY, 'Son yedek: 29 gün önce'],
    [30 * DAY, 'Son yedek: 1 ay önce'],
    [364 * DAY, 'Son yedek: 12 ay önce'],
    [365 * DAY, 'Son yedek: 1 yıl önce'],
    [800 * DAY, 'Son yedek: 2 yıl önce'],
  ])('%p ms önce → %s', (elapsed, expected) => {
    expect(lastBackupText(ago(elapsed), NOW)).toBe(expected);
  });

  it('gelecek tarih (saat kayması) az önce sayılır', () => {
    expect(lastBackupText(ago(-5 * HOUR), NOW)).toBe('Son yedek: az önce');
  });

  it.each([null, '', 'geçersiz'])('son yedek %p ise "Henüz yedek alınmadı."', (last) => {
    expect(lastBackupText(last, NOW)).toBe('Henüz yedek alınmadı.');
  });

  it('geçersiz şimdiki zamanda da güvenli döner', () => {
    expect(lastBackupText(ago(DAY), 'bozuk')).toBe('Henüz yedek alınmadı.');
  });
});
