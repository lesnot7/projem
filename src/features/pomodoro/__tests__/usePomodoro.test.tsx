import { act, renderHook, waitFor } from '@testing-library/react-native';
import { AppState } from 'react-native';

import { serializeTimer, startTimer } from '@/core/pomodoro';
import { usePomodoro } from '../usePomodoro';
import { setupPomodoroHarness, T0 } from '../testUtils/testHarness';

const MIN = 60_000;

describe('usePomodoro', () => {
  it('başlatınca oturum satırı, kalıcı durum ve bitiş bildirimi oluşur', async () => {
    const h = await setupPomodoroHarness();
    const { result } = await renderHook(() => usePomodoro(h.nowMs), { wrapper: h.wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => result.current.start('work', 25, null));
    expect(result.current.state.status).toBe('running');
    expect(result.current.remaining).toBe(25 * MIN);
    expect(h.notifier.scheduled).toEqual([[T0 + 25 * MIN, 'work']]);
    const [row] = await h.repos.focusSessions.list();
    expect(row).toMatchObject({ type: 'work', durationMin: 25, completedAt: null, courseId: null });
    expect(row.plannedEndAt).toBe(new Date(T0 + 25 * MIN).toISOString());
    expect(await h.repos.meta.get('pomodoro.active')).toContain('"running"');
  });

  it('kapalıyken biten oturum açılışta GERÇEK bitiş anıyla tamamlanır (açılış anıyla değil)', async () => {
    const h = await setupPomodoroHarness();
    const row = await h.repos.focusSessions.create({
      courseId: null, startedAt: new Date(T0).toISOString(), plannedEndAt: new Date(T0 + 25 * MIN).toISOString(),
      completedAt: null, durationMin: 25, type: 'work',
    });
    const st = startTimer({ sessionId: row.id, phase: 'work', durationMin: 25, courseId: null }, T0);
    await h.repos.meta.set('pomodoro.active', serializeTimer(st));
    h.clock.t = T0 + 10 * 60 * MIN; // ertesi gün açıldı

    const changed = jest.fn();
    const { result } = await renderHook(() => usePomodoro(h.nowMs, changed), { wrapper: h.wrapper });
    await waitFor(() => expect(result.current.finished).toBe('work'));

    expect(result.current.state.status).toBe('idle');
    const done = await h.repos.focusSessions.getById(row.id);
    expect(done?.completedAt).toBe(new Date(T0 + 25 * MIN).toISOString());
    expect(await h.repos.meta.get('pomodoro.active')).toBeNull();
    expect(changed).toHaveBeenCalled();
  });

  it('arka plandan öne gelince süre gerçek saatten kontrol edilir ve oturum biter', async () => {
    const h = await setupPomodoroHarness();
    let onChange: (s: string) => void = () => undefined;
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_t, cb) => {
      onChange = cb as (s: string) => void;
      return { remove: jest.fn() } as never;
    });
    const { result } = await renderHook(() => usePomodoro(h.nowMs), { wrapper: h.wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => result.current.start('break', 5, null));

    h.clock.t = T0 + 6 * MIN; // uygulama arka plandaydı
    await act(async () => onChange('active'));
    await waitFor(() => expect(result.current.finished).toBe('break'));
    expect(result.current.state.status).toBe('idle');
  });

  it('duraklat: kalan süre donar, bildirim iptal; devam: yeni bitişle yeniden kurulur', async () => {
    const h = await setupPomodoroHarness();
    const { result } = await renderHook(() => usePomodoro(h.nowMs), { wrapper: h.wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => result.current.start('work', 25, null));

    h.clock.t = T0 + 10 * MIN;
    await act(async () => result.current.pause());
    expect(result.current.state.status).toBe('paused');
    expect(result.current.remaining).toBe(15 * MIN);
    expect(h.notifier.cancels).toBe(1);

    h.clock.t = T0 + 60 * MIN;
    await act(async () => result.current.resume());
    expect(result.current.state.status).toBe('running');
    expect(h.notifier.scheduled.at(-1)).toEqual([T0 + 75 * MIN, 'work']);
  });

  it('iptal: oturum soft-delete, durum temizlenir, bildirim iptal', async () => {
    const h = await setupPomodoroHarness();
    const { result } = await renderHook(() => usePomodoro(h.nowMs), { wrapper: h.wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => result.current.start('work', 25, null));
    const [row] = await h.repos.focusSessions.list();

    await act(async () => result.current.cancel());
    expect(result.current.state.status).toBe('idle');
    expect(await h.repos.focusSessions.getById(row.id)).toBeNull();
    expect(await h.repos.focusSessions.getById(row.id, { includeDeleted: true })).not.toBeNull();
    expect(await h.repos.meta.get('pomodoro.active')).toBeNull();
  });

  it('bildirim izni reddedilse de sayaç çalışır', async () => {
    const h = await setupPomodoroHarness({ permission: false });
    const { result } = await renderHook(() => usePomodoro(h.nowMs), { wrapper: h.wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => result.current.start('work', 25, null));
    expect(result.current.state.status).toBe('running');
    expect(result.current.error).toBeNull();
    expect(h.notifier.scheduled).toHaveLength(0);
  });

  it('ders etiketi kaydedilir; bozuk kalıcı durum idle sayılır; ikinci başlatma yok sayılır', async () => {
    const h = await setupPomodoroHarness();
    await h.repos.meta.set('pomodoro.active', '{bozuk');
    const { result } = await renderHook(() => usePomodoro(h.nowMs), { wrapper: h.wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.state.status).toBe('idle');

    const course = await h.repos.courses.create({
      name: 'Fizik', term: null, weeklyHours: 3, theoryHours: 3, practiceHours: 0, absenceLimitPercent: 30,
      semesterWeeks: 14, practiceAbsenceLimitPercent: null, passingGrade: 50, finalMinGrade: null,
    });
    await act(async () => result.current.start('work', 25, course.id));
    await act(async () => result.current.start('work', 50, null));
    expect(await h.repos.focusSessions.list()).toHaveLength(1);
    expect((await h.repos.focusSessions.list())[0].courseId).toBe(course.id);
  });

  it('yedek geri yüklemesi satırı gizlediyse tamamlama hata vermeden sayacı kapatır', async () => {
    const h = await setupPomodoroHarness();
    const row = await h.repos.focusSessions.create({
      courseId: null, startedAt: new Date(T0).toISOString(), plannedEndAt: new Date(T0 + MIN).toISOString(),
      completedAt: null, durationMin: 1, type: 'work',
    });
    await h.repos.focusSessions.softDelete(row.id);
    const st = startTimer({ sessionId: row.id, phase: 'work', durationMin: 1, courseId: null }, T0);
    await h.repos.meta.set('pomodoro.active', serializeTimer(st));
    h.clock.t = T0 + 5 * MIN;
    const { result } = await renderHook(() => usePomodoro(h.nowMs), { wrapper: h.wrapper });
    await waitFor(() => expect(result.current.finished).toBe('work'));
    expect(result.current.error).toBeNull();
    expect(result.current.state.status).toBe('idle');
  });
});
