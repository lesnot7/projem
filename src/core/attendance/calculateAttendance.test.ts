import { calculateAttendance, limitHours, worseStatus } from './calculateAttendance';
import { attendanceStatusLabel, typeSummary } from './resultText';
import type { AttendanceCourse } from './types';

const course: AttendanceCourse = {
  theoryHours: 3,
  practiceHours: 1,
  absenceLimitPercent: 30,
  practiceAbsenceLimitPercent: null,
  semesterWeeks: 14,
};
const theory = (hours: number) => ({ type: 'theory' as const, hours });
const practice = (hours: number) => ({ type: 'practice' as const, hours });

describe('limitHours', () => {
  it('aşağı yuvarlar: 42 saat × %30 = 12,6 → 12', () => expect(limitHours(42, 30)).toBe(12));
  it('kayan nokta sapması hakkı düşürmez (14 × %30 = 4,2; 20 × %60 = 12)', () => {
    expect(limitHours(20, 60)).toBe(12);
    expect(limitHours(70, 30)).toBe(21);
    expect(limitHours(0.1 * 3 * 10, 100)).toBe(3);
  });
  it('0 yüzde veya 0 saat → 0', () => {
    expect(limitHours(42, 0)).toBe(0);
    expect(limitHours(0, 30)).toBe(0);
  });
});

describe('calculateAttendance', () => {
  it('teori ve uygulamayı ayrı hesaplar', () => {
    const r = calculateAttendance(course, [theory(4), practice(1)]);
    expect(r.theory).toMatchObject({ totalHours: 42, limit: 12, used: 4, remaining: 8, over: 0, status: 'safe' });
    expect(r.practice).toMatchObject({ totalHours: 14, limit: 4, used: 1, remaining: 3, status: 'safe' });
    expect(r.status).toBe('safe');
  });

  it('uygulama için ayrı yüzde kullanılır; null ise genel yüzde', () => {
    const r = calculateAttendance({ ...course, practiceAbsenceLimitPercent: 20 }, []);
    expect(r.practice).toMatchObject({ percent: 20, limit: 2 }); // 14 × %20 = 2,8
    expect(calculateAttendance(course, []).practice).toMatchObject({ percent: 30, limit: 4 });
  });

  it('eşikler: %75 → kritik, limit → doldu, üstü → aşıldı', () => {
    expect(calculateAttendance(course, [theory(8)]).theory?.status).toBe('safe'); // 8/12 = 0,67
    expect(calculateAttendance(course, [theory(9)]).theory?.status).toBe('critical'); // 0,75
    expect(calculateAttendance(course, [theory(12)]).theory?.status).toBe('full');
    const over = calculateAttendance(course, [theory(13)]).theory;
    expect(over).toMatchObject({ status: 'exceeded', remaining: 0, over: 1 });
  });

  it('genel durum iki türün kötüsüdür', () => {
    const r = calculateAttendance(course, [theory(1), practice(5)]);
    expect(r.theory?.status).toBe('safe');
    expect(r.practice?.status).toBe('exceeded');
    expect(r.status).toBe('exceeded');
  });

  it('saati olmayan tür null; hiç saat yoksa "none"', () => {
    const r = calculateAttendance({ ...course, practiceHours: 0 }, [practice(2)]);
    expect(r.practice).toBeNull(); // o türdeki kayıt hesaba girmez
    expect(r.theory).not.toBeNull();
    expect(calculateAttendance({ ...course, theoryHours: 0, practiceHours: 0 }, []).status).toBe('none');
  });

  it('ondalık saatler toplanır (0,5 + 1,5)', () => {
    expect(calculateAttendance(course, [theory(0.5), theory(1.5)]).theory?.used).toBe(2);
  });

  it('limit 0 iken hiç devamsızlık "Limit doldu"; kayıt varsa "Aşıldı"', () => {
    const c = { ...course, absenceLimitPercent: 0 };
    expect(calculateAttendance(c, []).theory?.status).toBe('full');
    expect(calculateAttendance(c, [theory(1)]).theory?.status).toBe('exceeded');
  });

  it('hafta sayısı değişince limit değişir', () => {
    expect(calculateAttendance({ ...course, semesterWeeks: 7 }, []).theory?.limit).toBe(6); // 21 × %30 = 6,3
  });
});

describe('worseStatus ve metinler', () => {
  it('sıralama: safe < critical < full < exceeded', () => {
    expect(worseStatus('safe', 'critical')).toBe('critical');
    expect(worseStatus('exceeded', 'full')).toBe('exceeded');
    expect(worseStatus('none', 'safe')).toBe('safe');
  });
  it('durum etiketleri ve özet cümleleri', () => {
    expect(attendanceStatusLabel('full')).toBe('Limit doldu');
    const r = calculateAttendance(course, [theory(8)]);
    expect(typeSummary(r.theory!)).toBe('Teori: 8 / 12 saat · 4 saat hakkın kaldı');
    expect(typeSummary(calculateAttendance(course, [theory(12)]).theory!)).toMatch(/Hakkın kalmadı/);
    expect(typeSummary(calculateAttendance(course, [theory(14)]).theory!)).toMatch(/2 saat aşıldı/);
  });
});
