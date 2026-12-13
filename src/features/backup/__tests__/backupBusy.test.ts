import { isBackupBusy, setBackupBusy } from '../backupBusy';

describe('backupBusy', () => {
  afterEach(() => setBackupBusy(false));

  it('varsayılan olarak meşgul değildir', () => {
    expect(isBackupBusy()).toBe(false);
  });

  it('ayarlanan değeri döndürür', () => {
    setBackupBusy(true);
    expect(isBackupBusy()).toBe(true);
    setBackupBusy(false);
    expect(isBackupBusy()).toBe(false);
  });
});
