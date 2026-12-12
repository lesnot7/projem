# Yol Haritası

Aktif faz: **Faz 1**

## Faz 1 — Veri Katmanı + Ders Yönetimi + JSON Yedekleme
- [x] Expo + TS + Expo Router iskeleti, Jest kurulumu
- [x] SQLite bağlantısı + migration altyapısı (`meta.schemaVersion`)
- [x] Repository arayüzleri + SQLite implementasyonu (soft delete, UUID)
- [ ] Ders CRUD ekranları
- [ ] JSON dışa aktarma / içe aktarma (`expo-file-system` + `expo-sharing`)

**Kabul:** Ders ekle/düzenle/sil çalışır; dışa aktarılan yedek temiz kurulumda geri yüklenir.

## Faz 2 — Geçme Hesaplayıcı
- [ ] `core/grading`: ağırlıklı ortalama, baraj, "finalden kaç almalıyım"
- [ ] Birim testler
- [ ] Ekran (ders başına bileşenler ve ağırlıklar)

**Kabul:** Bilinen örneklerde testler geçer; ekran sonucu doğru gösterir.

## Faz 3 — Devamsızlık Takipçisi
- [ ] `core/attendance`: teori/uygulama limiti, kalan hak, uyarı eşiği
- [ ] Birim testler
- [ ] Yoklama ekleme/silme ekranı

**Kabul:** Limit ders başına ayarlanabilir; kalan hak doğru hesaplanır.

## Faz 4 — Pomodoro (Zaman Damgalı + Bildirimli)
- [ ] `core/pomodoro`: bitiş zaman damgası ile kalan süre
- [ ] `expo-notifications` ile bitiş bildirimi
- [ ] İsteğe bağlı ders etiketi, basit günlük sayaç
- [ ] Arka plan/yeniden açma testi

**Kabul:** Uygulama arka plandayken sayaç kaymaz, bitişte bildirim gelir.

## V2'ye Ertelenenler
- Supabase sync
- Web çıktısı
- AGNO / harf notu
- Pomodoro istatistik ve grafikleri
- Tema, widget

## Dağıtım Notu
Önce Android; iOS (Apple 99$/yıl) sonra.
