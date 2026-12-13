import { parseNumber } from '../numbers/parseNumber';
import type { Phase } from './types';

export interface Preset {
  id: string;
  label: string;
  workMin: number;
  breakMin: number;
}

export const PRESETS: readonly Preset[] = [
  { id: '25-5', label: '25 / 5', workMin: 25, breakMin: 5 },
  { id: '50-10', label: '50 / 10', workMin: 50, breakMin: 10 },
];

export const MIN_MINUTES = 1;
export const MAX_MINUTES = 180;

export type MinutesInput = { ok: true; value: number } | { ok: false; message: string };

/** Özel süre: 1–180 arası tam dakika (ondalık virgül kabul edilmez). */
export function parseMinutes(text: string): MinutesInput {
  const n = parseNumber(text);
  if (!Number.isInteger(n) || n < MIN_MINUTES || n > MAX_MINUTES) {
    return { ok: false, message: `Süre ${MIN_MINUTES} ile ${MAX_MINUTES} dakika arasında tam sayı olmalı.` };
  }
  return { ok: true, value: n };
}

/** Bitişten sonra önerilen sonraki aşama (otomatik başlamaz). */
export function suggestedNext(phase: Phase): Phase {
  return phase === 'work' ? 'break' : 'work';
}

export const PHASE_LABEL: Record<Phase, string> = { work: 'Çalışma', break: 'Mola' };
