import { parseTimer, serializeTimer } from './serialize';
import { pauseTimer, startTimer } from './timer';
import { IDLE } from './types';

const running = startTimer({ sessionId: 's1', phase: 'work', durationMin: 25, courseId: 'c1' }, 1_000_000);

describe('serializeTimer / parseTimer', () => {
  it('çalışan ve duraklatılmış durumlar gidiş-dönüşte aynı kalır', () => {
    expect(parseTimer(serializeTimer(running))).toEqual(running);
    const paused = pauseTimer(running, 1_100_000);
    expect(parseTimer(serializeTimer(paused))).toEqual(paused);
  });

  it('ders etiketi null olabilir', () => {
    const s = startTimer({ sessionId: 's2', phase: 'break', durationMin: 5, courseId: null }, 5);
    expect(parseTimer(serializeTimer(s))).toEqual(s);
  });

  it('null, bozuk JSON ve geçersiz biçim idle olur', () => {
    const bad = [
      null, '', 'x{', '[]', '5', 'null',
      '{"status":"running"}',
      '{"status":"zzz","sessionId":"a","phase":"work","durationMin":5,"courseId":null,"startedAtMs":1}',
      '{"status":"running","sessionId":"a","phase":"nap","durationMin":5,"courseId":null,"startedAtMs":1,"endAtMs":2}',
      '{"status":"running","sessionId":"a","phase":"work","durationMin":0,"courseId":null,"startedAtMs":1,"endAtMs":2}',
      '{"status":"running","sessionId":"a","phase":"work","durationMin":5,"courseId":null,"startedAtMs":1}',
      '{"status":"paused","sessionId":"a","phase":"work","durationMin":5,"courseId":null,"startedAtMs":1,"remainingMs":-1}',
      '{"status":"running","sessionId":"","phase":"work","durationMin":5,"courseId":null,"startedAtMs":1,"endAtMs":2}',
    ];
    for (const text of bad) expect(parseTimer(text)).toEqual(IDLE);
  });
});
