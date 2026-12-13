import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import type { BackupIO } from './backupIO';

export const expoBackupIO: BackupIO = {
  async shareBackup(fileName, text) {
    if (!(await Sharing.isAvailableAsync())) {
      throw new Error('Bu cihazda paylaşım desteklenmiyor.');
    }
    const file = new File(Paths.cache, fileName);
    file.create({ overwrite: true });
    await file.write(text);
    try {
      await Sharing.shareAsync(file.uri, {
        mimeType: 'application/json',
        UTI: 'public.json',
        dialogTitle: 'Yedeği paylaş',
      });
    } finally {
      if (file.exists) file.delete(); // geçici kopya kalmasın
    }
  },

  async pickBackupText() {
    // Android bazı sağlayıcılarda .json'u application/octet-stream gösterir; bu yüzden tüm türler.
    const picked = await File.pickFileAsync({ mimeTypes: '*/*' });
    if (picked.canceled) return null;
    return picked.result.text();
  },
};
