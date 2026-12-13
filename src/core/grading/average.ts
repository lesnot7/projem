import type { ComponentKind } from './kind';
import { stabilize } from './round';
import type { ExamKind, GradeWarning, GradingComponent } from './types';

/** Yinelenenler çözülmüş bileşenler: ders başına en çok bir final ve bir makeup. */
export interface Resolved {
  regular: GradingComponent[];
  final: GradingComponent | null;
  makeup: GradingComponent | null;
  warnings: GradeWarning[];
}

/** Hesaba giren bir ağırlık dilimi. Final dilimi, girilmişse bütünlemenin notunu taşır. */
export interface Slot {
  kind: ComponentKind;
  weight: number;
  score: number | null;
  /** Yalnızca final diliminde: notu hangi sınav veriyor. */
  exam?: ExamKind;
}

/** Aynı türden birden çok satırda `updatedAt` en güncel olan kazanır; eşitlikte sonraki satır. */
function latest(list: GradingComponent[]): GradingComponent | null {
  let best: GradingComponent | null = null;
  for (const c of list) {
    if (best === null || c.updatedAt >= best.updatedAt) best = c;
  }
  return best;
}

export function resolveComponents(components: readonly GradingComponent[]): Resolved {
  const warnings: GradeWarning[] = [];
  const finals = components.filter((c) => c.kind === 'final');
  const makeups = components.filter((c) => c.kind === 'makeup');
  if (finals.length > 1 || makeups.length > 1) warnings.push({ code: 'DUPLICATE_KIND' });

  const final = latest(finals);
  let makeup = latest(makeups);
  if (makeup !== null && final === null) {
    warnings.push({ code: 'MAKEUP_WITHOUT_FINAL' });
    makeup = null;
  }
  return { regular: components.filter((c) => c.kind === 'regular'), final, makeup, warnings };
}

/** Makeup notu girilmişse final'in yerine geçer ve final'in ağırlığını devralır. */
export function effectiveSlots(r: Resolved): Slot[] {
  const slots: Slot[] = r.regular.map((c) => ({ kind: 'regular', weight: c.weight, score: c.score }));
  if (r.final !== null) {
    const useMakeup = r.makeup !== null && r.makeup.score !== null;
    slots.push({
      kind: 'final',
      weight: r.final.weight,
      score: useMakeup ? r.makeup!.score : r.final.score,
      exam: useMakeup ? 'makeup' : 'final',
    });
  }
  return slots;
}

export interface AverageInfo {
  /** Girilmiş dilimlerin ağırlıklı ortalaması (stabilize); hiçbiri girilmediyse `null`. */
  average: number | null;
  weightSum: number;
  /** Girilmiş (notu olan) dilimlerin ağırlık toplamı. */
  enteredWeight: number;
  /** Tüm dilimler girilmiş **ve** ağırlık toplamı tam 100 mü? (Eksik ağırlık = henüz tamam değil.) */
  complete: boolean;
}

/**
 * Tam girişte (tüm notlar girilmiş ve ağırlık toplamı 100) Σ(not·ağırlık)/100; aksi halde girilen
 * ağırlığa bölünür (ör. yalnızca Vize %30 = 60 girildiyse ortalama 60; 18 değil). Toplam ≠ 100 iken
 * sonuç hiçbir zaman kesin sayılmaz (`complete` false → durum `pending`).
 */
export function computeAverage(slots: readonly Slot[]): AverageInfo {
  const weightSum = stabilize(slots.reduce((s, x) => s + x.weight, 0));
  const entered = slots.filter((s) => s.score !== null);
  const enteredWeight = stabilize(entered.reduce((s, x) => s + x.weight, 0));
  const complete = slots.length > 0 && entered.length === slots.length && weightSum === 100;
  const divisor = complete ? 100 : enteredWeight;
  if (entered.length === 0 || divisor <= 0) return { average: null, weightSum, enteredWeight, complete };
  const total = entered.reduce((s, x) => s + (x.score as number) * x.weight, 0);
  return { average: stabilize(total / divisor), weightSum, enteredWeight, complete };
}
