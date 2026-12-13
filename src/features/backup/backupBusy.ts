/**
 * Yedekleme işlemi sürerken sekme değişimini engellemek için basit paylaşılan durum.
 * (`beforeRemove` sekme geçişinde tetiklenmez; sekme çubuğu `tabPress` ile bunu okur.)
 */
let busy = false;

export function setBackupBusy(value: boolean): void {
  busy = value;
}

export function isBackupBusy(): boolean {
  return busy;
}
