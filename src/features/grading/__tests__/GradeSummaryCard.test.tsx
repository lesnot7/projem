import { render, screen } from '@testing-library/react-native';

import { calculateGrade } from '@/core/grading';
import { toGradingComponent } from '../toGradingComponent';
import { GradeSummaryCard } from '../GradeSummaryCard';
import { setupGradingHarness } from '../testUtils/testHarness';

async function show(build: (h: Awaited<ReturnType<typeof setupGradingHarness>>) => Promise<unknown>) {
  const h = await setupGradingHarness();
  await build(h);
  const rows = await h.repos.gradeComponents.listByCourse(h.course.id);
  const result = calculateGrade(h.course, rows.map(toGradingComponent));
  await render(<GradeSummaryCard result={result} hasComponents={rows.length > 0} />);
}

describe('GradeSummaryCard (kabul örnekleri)', () => {
  it('bileşen yokken boş durum', async () => {
    await show(async () => {});
    expect(screen.getByText('Sonucu görmek için sınav / ödev ekle.')).toBeTruthy();
  });

  it('Veri Yapıları, final boş: ort. 55, Henüz belli değil, finalden en az 63,33', async () => {
    await show(async ({ add }) => {
      await add('Vize', 'regular', 40, 55);
      await add('Final', 'final', 60, null);
    });
    expect(screen.getByText('Ortalama: 55')).toBeTruthy();
    expect(screen.getByText('Henüz belli değil')).toBeTruthy();
    expect(screen.getByText('Finalden en az 63,33 almalısın')).toBeTruthy();
    expect(screen.queryByText(/0 varsayıldı/)).toBeNull(); // diğer bileşenlerin hepsi girilmiş
  });

  it('girilmemiş başka bileşen varsa 0 varsayımı uyarısı çıkar', async () => {
    await show(async ({ add }) => {
      await add('Vize', 'regular', 40, 55);
      await add('Ödev', 'regular', 10, null);
      await add('Final', 'final', 50, null);
    });
    expect(screen.getByText('Girilmemiş diğer sınav / ödevler 0 varsayıldı.')).toBeTruthy();
  });

  it('Veri Yapıları, final 40: ort. 46, Kaldı, bütünlemeden en az 63,33', async () => {
    await show(async ({ add }) => {
      await add('Vize', 'regular', 40, 55);
      await add('Final', 'final', 60, 40);
      await add('Bütünleme', 'makeup', 0, null);
    });
    expect(screen.getByText('Ortalama: 46')).toBeTruthy();
    expect(screen.getByText('Kaldı')).toBeTruthy();
    expect(screen.getByText('Bütünlemeden en az 63,33 almalısın')).toBeTruthy();
  });

  it('Veri Yapıları, bütünleme 70: ort. 64, Geçti', async () => {
    await show(async ({ add }) => {
      await add('Vize', 'regular', 40, 55);
      await add('Final', 'final', 60, 40);
      await add('Bütünleme', 'makeup', 0, 70);
    });
    expect(screen.getByText('Ortalama: 64')).toBeTruthy();
    expect(screen.getByText('Geçti')).toBeTruthy();
  });

  it('Algoritma Analizi: ort. 63 ama final barajı altında → Kaldı + baraj uyarısı', async () => {
    await show(async ({ add }) => {
      await add('Vize', 'regular', 40, 90);
      await add('Final', 'final', 60, 45);
    });
    expect(screen.getByText('Ortalama: 63')).toBeTruthy();
    expect(screen.getByText('Kaldı')).toBeTruthy();
    expect(screen.getByText(/baraj notunun altında/)).toBeTruthy();
  });

  it('Veritabanı Sistemleri: ödev 100 → "60 (59,5 yuvarlandı)" Geçti', async () => {
    await show(async ({ add }) => {
      await add('Vize', 'regular', 30, 65);
      await add('Ödev', 'regular', 10, 100);
      await add('Final', 'final', 60, 50);
    });
    expect(screen.getByText('Ortalama: 60 (59,5 yuvarlandı)')).toBeTruthy();
    expect(screen.getByText('Geçti')).toBeTruthy();
  });

  it('yalnızca Vize %30 = 60: Kaldı değil, ortalama 60, Henüz belli değil + yönlendirici uyarı', async () => {
    await show(async ({ add }) => {
      await add('Vize', 'regular', 30, 60);
    });
    expect(screen.getByText('Ortalama: 60')).toBeTruthy();
    expect(screen.getByText('Henüz belli değil')).toBeTruthy();
    expect(screen.queryByText('Kaldı')).toBeNull();
    expect(screen.getByText(/Toplam ağırlık %30; kalan %70'i de ekleyince sonuç netleşir/)).toBeTruthy();
  });

  it('ağırlık toplamı ≠ 100 uyarısı gösterilir', async () => {
    await show(async ({ add }) => {
      await add('Vize', 'regular', 40, 55);
      await add('Final', 'final', 50, null);
    });
    expect(screen.getByText(/Toplam ağırlık %90; kalan %10'i/)).toBeTruthy();
  });
});
