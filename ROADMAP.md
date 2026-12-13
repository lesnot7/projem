# Yol Haritası

Aktif faz: **Faz 1**

## Faz 1 — Veri Katmanı + Ders Yönetimi + JSON Yedekleme
- [x] Expo + TS + Expo Router iskeleti, Jest kurulumu
- [x] SQLite bağlantısı + migration altyapısı (`meta.schemaVersion`)
- [x] Repository arayüzleri + SQLite implementasyonu (soft delete, UUID)
- [x] Ders CRUD ekranları
- [x] JSON dışa aktarma / içe aktarma (`expo-file-system` + `expo-sharing`)

**Kabul:** Ders ekle/düzenle/sil çalışır; dışa aktarılan yedek temiz kurulumda geri yüklenir.
Durum: Android Expo Go'da temiz kuruluma geri yükleme doğrulandı. Kalan kenar durumlar aşağıdaki sağlamlaştırma planında.

## Faz 1 Sonrası — Sağlamlaştırma (Faz 2'den önce)
Kaynak: Android Expo Go cihaz testi (alt buton kesik, alt alan klavye arkasında kalıyor, içe aktarma özeti
belirsiz, silinen ders eski yedekle geri gelmiyor) ve kod incelemesi.
Kurallar: her adım ≤150 satır, her adım sonrası `npm run check`, grup başına bir commit (Conventional Commits).
Numaralar tartışmadaki sırayı korur; 8. madde bilerek en sonda.

### Grup A — Cihazda görülen hatalar
- [x] 1. `ActionFooter` (`src/ui`): Kaydet/Sil kaydırılan alanın dışında, sabit alt çubukta; güvenli alan boşluğu + en az 12 dp
- [x] 2. `useScrollIntoView` (`src/ui`): odaktaki alan klavyenin üstünde görünür kalır; saf `scrollTargetY` + testler;
  `KeyboardAvoidingView` çift düzeltme yapıyorsa kaldırılır (hazır klavye paketleri Expo Go'da çalışmaz, saf RN)

### Grup B — Yedekleme anlamı ve sağlamlık
- [x] 3. Özet ayrımı: `skipped` → `unchanged` (zaten aynı) / `keptLocal` (yerelde daha yeni); özet cümlesi + `keptLocal` varsa ipucu
- [x] 4. "Yedeğin haline döndür" modu: yedekteki kayıtlar zaman damgasına bakmadan kazanır, yedekte olmayan yerel
  kayıtlar soft-delete (fiziksel DELETE yok, kaskad korunur); onayda üç seçenek (İptal / Birleştir / Yedeğin haline döndür);
  otomatik yedek her modda alınır; testler: silmeyi geri alma, yerel kayıtları gizleme, idempotent, hatada rollback
- [x] 5. Paylaşım dayanıklılığı: geçici dosyayı hemen silmeyip sonraki dışa aktarmada temizle (Android alıcı sonradan okuyabilir),
  mesaj "Yedek paylaşıma hazırlandı", dosya adında yerel tarih + saat
- [x] 6. İçe aktarma girdi koruması: okumadan önce `File.size` kontrolü, işlem sürerken geri tuşunu engelle, durum mesajları için erişilebilirlik duyurusu
- [x] 7. Son yedek bilgisi: `lastExportedAt` (`meta` tablosunda, cihaza özgü; yedeğe girmez, restore etkilemez) + yedek ekranında "Son yedek: 3 gün önce"

### Grup C — Faz 2 öncesi
- [x] 9. Altın dosya testi: repoda şimdiki sürümden gerçek yedek dosyası, her sürümde ayrıştırılır;
  "her eski sürüm için yedek migrate adımı var" testi
- [x] 10. Ortak parçaları taşı: `RepositoryProvider`, `useUnsavedChangesGuard`, `errorMessage`, `parseNumber`;
  yüzde aralığı kuralı tek kaynak (`core`); virgüllü `formatNumber`; tablette tek kalan son kart düzeltmesi; `.gitattributes`
- [ ] 11. Faz 2 hazırlığı (kod yok, karar): "ders detayı" ekranı ve `(tabs)` yapısı; "Final" bileşeni için alan
  (`isFinal`/`kind`, ilk gerçek migration + yedek migrate adımı); kullanıcıdan gerçek hesap örnekleri
  (ağırlık, not, baraj, yuvarlama, bütünleme kapsamı)

### Sona bırakıldı
- [ ] 8. Otomatik yedek listesi: paylaş / geri yükle ekranı; aynı içerikli otomatik yedeği tekrar yazmama

### Cihazda doğrulanacak (Expo Go, her grup sonrası)
- [ ] Paylaşımın karşı tarafı: Drive/Gmail'e gönder, alıcıda dosya boş değil, oradan geri indirip yükle
  - Bilinen platform sınırı (kabul edildi): Android paylaşım penceresi geri tuşuyla kapatılınca `shareAsync` yine boş döner; "Yedek paylaşıma hazırlandı" ve "Son yedek: az önce" görünür. İptal ile gönderim ayırt edilemez, V1'de dokunulmuyor.
- [ ] Seçici kaynakları: İndirilenler, Drive, Gmail eki (Android `content://` okuması)
- [ ] Hata dosyaları: bozuk JSON, fotoğraf, `schemaVersion: 2`, aralık dışı not, seçici iptali; veri değişmemeli
  - Doğrulandı: JSON olmayan dosya reddi. Kalan: fotoğraf, `schemaVersion: 2`, aralık dışı not, seçici iptali
- [ ] Dayanıklılık: çift dokunuş, paylaşım açıkken arka plana alma, döndürme
- [x] Yedeğin haline döndür: silinen ders geri gelir, yedekte olmayan ders gizlenir; Android Alert üç düğmesi doğru sırada
- [ ] Girdi koruması: çok büyük dosya (video) seçilince okunmadan hata verir; işlem sürerken geri tuşu/başlık oku/jest çıkışı engeller; TalkBack durum mesajlarını tek kez okur (hata mesajında çift okuma var mı)
- [ ] Sayı gösterimi ve tablet: ders kartında ve formda ondalık virgül (`4,5`); tablette 3 dersle son kart yarım genişlikte kalır
- [x] Form: alt alanlar klavye açıkken görünür, alt butonlar tam görünür (3 tuş ve hareket çubuğu)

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
