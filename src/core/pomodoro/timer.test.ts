import {
  cancelTimer,
  completionMs,
  formatClock,
  isFinished,
  pauseTimer,
  remainingMs,
  resumeTimer,
  startTimer,
} from './timer';
import { IDLE } from './types';

const T0 = Date.UTC(2026, 5, 1, 10, 0, 0);
const MIN = 60_000;
const base = { sessionId: 's1', phase: 'work' as const, durationMin: 25, courseId: null };

describe('startTimer / remainingMs', () => {
  it('bitiş = başlangıç + süre; kalan süre gerçek saatten hesaplanır', () => {
    const s = startTimer(base, T0);
    expect(s).toMatchObject({ status: 'running', startedAtMs: T0, endAtMs: T0 + 25 * MIN });
    expect(remainingMs(s, T0)).toBe(25 * MIN);
    expect(remainingMs(s, T0 + 10 * MIN)).toBe(15 * MIN);
  });

  it('arka planda/kapalıyken geçen süre sayılır (tik sayısına bakılmaz)', () => {
    const s = startTimer(base, T0);
    expect(remainingMs(s, T0 + 24 * MIN + 30_000)).toBe(30_000);
    expect(remainingMs(s, T0 + 3 * 60 * MIN)).toBe(0);
  });

  it('saat geri alınırsa kalan süre oturum süresini aşmaz', () => {
    expect(remainingMs(startTimer(base, T0), T0 - 5 * MIN)).toBe(25 * MIN);
  });

  it('idle için 0', () => expect(remainingMs(IDLE, T0)).toBe(0));
});

describe('isFinished / completionMs', () => {
  it('bitiş anında ve sonrasında biter; öncesinde bitmez', () => {
    const s = startTimer(base, T0);
    expect(isFinished(s, T0 + 25 * MIN - 1)).toBe(false);
    expect(isFinished(s, T0 + 25 * MIN)).toBe(true);
    expect(isFinished(IDLE, T0)).toBe(false);
  });

  it('tamamlanma anı bitiş zamanıdır, açılış anı değil', () => {
    const s = startTimer(base, T0);
    expect(completionMs(s)).toBe(T0 + 25 * MIN); // ertesi sabah açılsa da
    expect(completionMs(pauseTimer(s, T0 + MIN))).toBeNull();
    expect(completionMs(IDLE)).toBeNull();
  });
});

describe('duraklat / devam', () => {
  it('duraklatınca kalan süre donar; devam edince yeni bitiş şimdi + kalan', () => {
    const running = startTimer(base, T0);
    const paused = pauseTimer(running, T0 + 10 * MIN);
    expect(paused).toMatchObject({ status: 'paused', remainingMs: 15 * MIN, sessionId: 's1' });
    expect(remainingMs(paused, T0 + 99 * MIN)).toBe(15 * MIN); // beklerken değişmez
    expect(isFinished(paused, T0 + 99 * MIN)).toBe(false);

    const resumed = resumeTimer(paused, T0 + 60 * MIN);
    expect(resumed).toMatchObject({ status: 'running', endAtMs: T0 + 75 * MIN, startedAtMs: T0 });
    expect(remainingMs(resumed, T0 + 70 * MIN)).toBe(5 * MIN);
  });

  it('geçersiz geçişler durumu değiştirmez', () => {
    const running = startTimer(base, T0);
    expect(resumeTimer(running, T0)).toBe(running);
    expect(pauseTimer(IDLE, T0)).toBe(IDLE);
    expect(pauseTimer(pauseTimer(running, T0), T0 + MIN).status).toBe('paused');
  });

  it('iptal idle döner', () => expect(cancelTimer()).toEqual(IDLE));
});

describe('formatClock', () => {
  it('saniyeyi yukarı yuvarlar; 0:00 yalnızca bitince', () => {
    expect(formatClock(25 * MIN)).toBe('25:00');
    expect(formatClock(59_001)).toBe('01:00');
    expect(formatClock(1)).toBe('00:01');
    expect(formatClock(0)).toBe('00:00');
    expect(formatClock(-5)).toBe('00:00');
    expect(formatClock(90 * MIN)).toBe('90:00');
  });
});
