import { formatNumber } from '../numbers/formatNumber';
import type { ExamKind, GradeResult, GradeStatus } from './types';

const STATUS: Record<GradeStatus, string> = {
  pass: 'Geçti',
  fail: 'Kaldı',
  pending: 'Henüz belli değil',
};

export function statusLabel(status: GradeStatus): string {
  return STATUS[status];
}

/** "60" ya da değer yuvarlanmışa eşit değilse "60 (59,5 yuvarlandı)"; ortalama yoksa "—". */
export function averageText(result: Pick<GradeResult, 'average' | 'rounded'>): string {
  const { average, rounded } = result;
  if (average === null || rounded === null) return '—';
  const raw = formatNumber(average);
  const main = formatNumber(rounded);
  return raw === main ? main : `${main} (${raw} yuvarlandı)`;
}

const EXAM_TEXT: Record<ExamKind, string> = { final: 'Finalden', makeup: 'Bütünlemeden' };

/**
 * "Finalden en az 63,33 almalısın" / "Bütünlemeden en az X almalısın".
 * Hedef yoksa satır yoktur. Hedef 100'ü aşıyorsa (`UNREACHABLE`) sayı yazılmaz; uyarı metni söyler.
 * "Garantiledin" (`GUARANTEED`) `target.ts` gereği yalnızca baraj yoksa çıkar; baraj varsa hedef
 * zaten baraj notudur ve burada normal satır olarak yazılır.
 */
export function targetLines(result: Pick<GradeResult, 'target' | 'makeupTarget' | 'warnings'>): string[] {
  const unreachable = (exam: ExamKind) =>
    result.warnings.some((w) => w.code === 'UNREACHABLE' && w.exam === exam);
  const lines: string[] = [];
  if (result.target !== null && !unreachable('final')) {
    lines.push(`${EXAM_TEXT.final} en az ${formatNumber(result.target)} almalısın`);
  }
  if (result.makeupTarget !== null && !unreachable('makeup')) {
    lines.push(`${EXAM_TEXT.makeup} en az ${formatNumber(result.makeupTarget)} almalısın`);
  }
  return lines;
}
