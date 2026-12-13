import { dailyTotals } from './dailyTotals';

/** Yerel saatle bir an üretir (testin saat diliminden bağımsız olması için). */
const at = (y: number, mo: number, d: number, h: number, mi = 0) => new Date(y, mo - 1, d, h, mi).toISOString();

describe('dailyTotals', () => {
  it('yalnızca o yerel günde tamamlanan çalışma oturumlarını sayar', () => {
    const sessions = [
      { type: 'work' as const, completedAt: at(2026, 3, 5, 10), durationMin: 25 },
      { type: 'work' as const, completedAt: at(2026, 3, 5, 23, 59), durationMin: 50 },
      { type: 'work' as const, completedAt: at(2026, 3, 6, 0, 10), durationMin: 25 }, // ertesi yerel gün
      { type: 'break' as const, completedAt: at(2026, 3, 5, 11), durationMin: 5 }, // mola sayılmaz
      { type: 'work' as const, completedAt: null, durationMin: 25 }, // bitmemiş
    ];
    expect(dailyTotals(sessions, '2026-03-05')).toEqual({ count: 2, minutes: 75 });
    expect(dailyTotals(sessions, '2026-03-06')).toEqual({ count: 1, minutes: 25 });
    expect(dailyTotals([], '2026-03-05')).toEqual({ count: 0, minutes: 0 });
  });

  it('gece 00:30 yerel bitiş yeni günün sayacına yazılır, önceki günün değil', () => {
    const night = [{ type: 'work' as const, completedAt: at(2026, 3, 5, 0, 30), durationMin: 25 }];
    expect(dailyTotals(night, '2026-03-05').count).toBe(1);
    expect(dailyTotals(night, '2026-03-04').count).toBe(0);
  });

  it('bozuk tarihi atlar', () => {
    expect(dailyTotals([{ type: 'work', completedAt: 'bozuk', durationMin: 25 }], '2026-03-05').count).toBe(0);
  });
});
