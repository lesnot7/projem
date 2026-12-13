import { migrateBackup } from './migrate';
import { isIsoUtc } from './rowSpecs';
import {
  MAX_BACKUP_CHARS,
  type BackupError,
  type BackupErrorCode,
  type ParseBackupOptions,
  type ParseBackupResult,
} from './types';
import { validateData } from './validateData';

function fail(code: BackupErrorCode, message: string, detail?: string): ParseBackupResult {
  const error: BackupError = detail === undefined ? { code, message } : { code, message, detail };
  return { ok: false, error };
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/**
 * Yedek metnini doğrular ve güncel sürüme taşır. Sıra: boyut → JSON → biçim → sürüm
 * (gelecek sürüm reddedilir, eski sürüm migrate edilir) → zarf alanları → satırlar.
 * Hiçbir şey yazmaz; dönen `backup` yalnızca bilinen alanları içerir.
 */
export function parseBackup(text: string, options: ParseBackupOptions): ParseBackupResult {
  const { supportedVersion, migrations } = options;
  if (typeof text !== 'string') return fail('invalid-format', 'Yedek dosyası okunamadı.');
  if (text.length > MAX_BACKUP_CHARS) {
    return fail('too-large', 'Yedek dosyası çok büyük; geçerli bir yedek olmayabilir.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return fail('invalid-json', 'Dosya geçerli bir JSON değil.');
  }
  if (!isObject(parsed)) return fail('invalid-format', 'Bu dosya bir yedek dosyasına benzemiyor.');

  const version = parsed.schemaVersion;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    return fail('invalid-format', 'Yedek sürüm bilgisi (schemaVersion) eksik veya geçersiz.', 'schemaVersion');
  }
  if (version > supportedVersion) {
    return fail(
      'future-version',
      `Bu yedek uygulamanın daha yeni bir sürümünden (şema ${version}). ` +
        `Bu sürüm şema ${supportedVersion}'e kadar destekliyor; uygulamayı güncelleyin.`,
      'schemaVersion',
    );
  }

  let envelope = parsed;
  if (version < supportedVersion) {
    const migrated = migrateBackup(parsed, version, supportedVersion, migrations);
    if (!migrated.ok) return fail('migration-failed', migrated.message, 'schemaVersion');
    envelope = migrated.value;
  }

  const { exportedAt, appVersion } = envelope;
  if (!isIsoUtc(exportedAt)) {
    return fail('invalid-format', 'Yedek dosyasındaki dışa aktarma zamanı geçersiz.', 'exportedAt');
  }
  if (typeof appVersion !== 'string') {
    return fail('invalid-format', 'Yedek dosyasındaki uygulama sürümü geçersiz.', 'appVersion');
  }

  const result = validateData(envelope.data);
  if (!result.ok) return { ok: false, error: result.error };
  return {
    ok: true,
    backup: { schemaVersion: supportedVersion, exportedAt, appVersion, data: result.data },
  };
}
