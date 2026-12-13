import { statusAnnouncement } from '../statusAnnouncement';

const zero = { added: 0, updated: 0, unchanged: 0, keptLocal: 0, hidden: 0 };
const result = (settings = zero) => ({
  courses: { ...zero, added: 2 }, gradeComponents: zero, absences: zero, focusSessions: zero, settings,
});

describe('statusAnnouncement', () => {
  it('idle için duyuru yok', () => {
    expect(statusAnnouncement({ kind: 'idle' })).toBeNull();
  });

  it('ilerleme metinleri', () => {
    expect(statusAnnouncement({ kind: 'busy', action: 'export' })).toBe('Yedek hazırlanıyor…');
    expect(statusAnnouncement({ kind: 'busy', action: 'import' })).toBe('Geri yükleniyor…');
  });

  it('dışa aktarma: paylaşıma hazırlandı', () => {
    expect(statusAnnouncement({ kind: 'exported' })).toBe('Yedek paylaşıma hazırlandı.');
  });

  it('geri yükleme: özet; keptLocal varsa ipucu da eklenir', () => {
    expect(statusAnnouncement({ kind: 'imported', result: result() })).toBe(
      'Geri yükleme tamamlandı: 2 eklendi, 0 güncellendi, 0 zaten aynı.',
    );
    const text = statusAnnouncement({ kind: 'imported', result: result({ ...zero, keptLocal: 3 }) });
    expect(text).toMatch(/3 yerelde daha yeni olduğu için korundu\. Yerelde daha yeni olan 3 kayıt/);
  });

  it('hata: mesajın kendisi', () => {
    expect(statusAnnouncement({ kind: 'error', message: 'Dosya geçerli bir JSON değil.' })).toBe(
      'Dosya geçerli bir JSON değil.',
    );
  });
});
