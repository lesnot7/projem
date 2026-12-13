# Yol Haritası

Aktif faz: **V1 kodu tamam** — kalan: Faz 3, Faz 4 ve Madde 8 için toplu cihaz doğrulaması (aşağıdaki "Cihazda doğrulanacak" listesi)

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
- [x] 11. Faz 2 hazırlığı (kod yok, karar; kararlar `ARCHITECTURE.md` "Not Hesabı Kuralları" ve aşağıdaki Faz 2 örneklerinde): "ders detayı" ekranı ve `(tabs)` yapısı; "Final" bileşeni için alan
  (`isFinal`/`kind`, ilk gerçek migration + yedek migrate adımı); kullanıcıdan gerçek hesap örnekleri
  (ağırlık, not, baraj, yuvarlama, bütünleme kapsamı)

### Sona bırakıldı
- [x] 8. Otomatik yedek listesi: paylaş / geri yükle ekranı; aynı içerikli otomatik yedeği tekrar yazmama

### Cihazda doğrulanacak (Expo Go, her grup sonrası)
- [ ] Paylaşımın karşı tarafı: Drive/Gmail'e gönder, alıcıda dosya boş değil, oradan geri indirip yükle
  - Bilinen platform sınırı (kabul edildi): Android paylaşım penceresi geri tuşuyla kapatılınca `shareAsync` yine boş döner; "Yedek paylaşıma hazırlandı" ve "Son yedek: az önce" görünür. İptal ile gönderim ayırt edilemez, V1'de dokunulmuyor.
- [ ] Seçici kaynakları: İndirilenler, Drive, Gmail eki (Android `content://` okuması)
- [ ] Hata dosyaları: bozuk JSON, fotoğraf, `schemaVersion: 2`, aralık dışı not, seçici iptali; veri değişmemeli
  - Doğrulandı: JSON olmayan dosya reddi. Kalan: fotoğraf, `schemaVersion: 2`, aralık dışı not, seçici iptali
- [ ] Dayanıklılık: çift dokunuş, paylaşım açıkken arka plana alma, döndürme
- [x] Yedeğin haline döndür: silinen ders geri gelir, yedekte olmayan ders gizlenir; Android Alert üç düğmesi doğru sırada
- [ ] Girdi koruması: çok büyük dosya (video) seçilince okunmadan hata verir; işlem sürerken geri tuşu/başlık oku/jest çıkışı engeller; TalkBack durum mesajlarını tek kez okur (hata mesajında çift okuma var mı)
- [ ] Veritabanı yükseltme: v1 veritabanıyla (dolu veri) açılınca veri kaybı yok, `Final` adlı bileşenler `final`, diğerleri `regular` (ilk gerçek `ALTER TABLE`; Expo Go'da eski sürümden güncelle)
- [ ] Sayı gösterimi ve tablet: ders kartında ve formda ondalık virgül (`4,5`); tablette 3 dersle son kart yarım genişlikte kalır
- [ ] Gezinti (Faz 2 / Adım 4): sekmeler Dersler | Pomodoro | Ayarlar; Ayarlar'da yedekleme çalışır, işlem sürerken sekme değişmez;
  kart → ders detayı → Düzenle; ders silinince listeye dönülür (geri tuşu silinmiş detayı göstermez); Android geri tuşu
- [ ] Not bileşenleri (Faz 2 / Adım 5): Final varken Final seçeneği, Final yokken Bütünleme seçeneği kapalı; Bütünleme'de ağırlık alanı yok;
  boş not "Girilmedi", `0` "0" görünür; `4,5` girişi; Final silerken bütünleme uyarısı; sonuç kartı kabul örneklerini gösterir
- [ ] Cihaz testi düzeltmeleri: yalnızca Vize girilince "Henüz belli değil" + ortalama girilen ağırlık üzerinden + "kalan %X" uyarısı; durum rozeti uzun metinde alt satıra geçer;
  Bütünleme girilince Final soluk + "(Yerine bütünleme geçerli)"; "Düzenle" ikincil buton, başlık "Ders detayı"; "Sınavlar ve notlar" / "Sınav / ödev ekle"
- [ ] Satır içi kartlar (Faz 2 / Adım 6): yeni derste Vize %40 + Final %60 hazır gelir; not/ağırlık yazıp alandan çıkınca sonuç kartı güncellenir; kart değerleri klavyenin arkasında kalmaz (Android + iOS); `+ Sınav ekle` yeni kartın adına odaklanır; Final silerken bütünleme uyarısı; geçersiz not hata gösterir, kaydedilmez
- [ ] Devamsızlık (Faz 3): ders formunda "Dönem hafta sayısı" (14) ve uygulama saati > 0 iken "Uygulama devamsızlık sınırı"; ders detayında özet kartı limit/kalan hakkı gösterir; Bugün/Dün ve GG.AA.YYYY girişi (gece 00:00–02:59'da bugün doğru); teori/uygulama saati 0 olan tür kapalı; kayıt silme onayı; alttaki form alanları klavyenin arkasında kalmaz; v2 veritabanıyla açılınca dersler 14 hafta alır, eski yedek (v2) yüklenir
- [ ] Pomodoro (Faz 4): Başlat → arka plana at / ekranı kilitle → bitişte bildirim gelir (izin istemi çıkar, Android'de "Pomodoro" kanalı); geri açınca sayaç kaymamış; uygulamayı tamamen kapatıp bitişten sonra aç: oturum tamamlanmış, "bitti" uyarısı ve bugünün sayacı doğru; duraklat/devam (kalan süre korunur, yeni bildirim); iptal (bildirim gelmez, sayaç artmaz); bildirim iznini reddet: sayaç yine çalışır; 25/5, 50/10, özel süre (kapatıp açınca hatırlanır); ders etiketi; gece yarısı civarı biten oturum o günün sayacına yazılır; Özel süre alanları klavyenin arkasında kalmaz; Pomodoro sekmesi yedekleme sürerken de açılır, yedek dosyasında `pomodoro.active` yok
- [ ] Otomatik yedek listesi (Madde 8): Ayarlar'da "Otomatik yedekler" en yeni önce, yerel tarih ve boyutla görünür; bir yedek içe aktarınca listeye yenisi eklenir, aynı içerikle tekrar içe aktarınca eklenmez; "Geri yükle" üzerine yazma uyarısı + üç seçenek gösterir, işlem sürerken sekme/geri kilitlidir; geri yüklemeden sonra liste güncellenir; "Paylaş" Drive/Gmail'e gider ve "Son yedek" zamanını değiştirmez; 5'ten fazla yedek birikmez
- [x] Form: alt alanlar klavye açıkken görünür, alt butonlar tam görünür (3 tuş ve hareket çubuğu)

## Faz 2 — Geçme Hesaplayıcı
Kurallar: `ARCHITECTURE.md` → "Not Hesabı Kuralları".
- [x] 1. Migration 0002: `grade_components.kind` (`regular|final|makeup`, NOT NULL DEFAULT `regular`), `core/backup/migrate.ts` `from: 1` adımı
  (ad `toLocaleLowerCase('tr-TR').trim() === 'final'` → `final`), `fixtures/backups/v2.json`, rowSpecs/columns, testler
- [x] 2. `core/grading`: kind doğrulaması (≤1 final, ≤1 makeup, makeup için final şart), ağırlıklı ortalama, yuvarlama, durum,
  hedef, uyarılar; aşağıdaki üç örnek birebir birim test
- [x] 3. Repository: `kind` alanı, kural ihlalinde açık hata
- [x] 4. Gezinti: `(tabs)` = Dersler | Pomodoro | Ayarlar; `course/[id]` ders detayı; `course/[id]/edit` düzenleme
- [x] 5. Not bileşenleri ekranı + sonuç özeti (ortalama, durum, "en az X", uyarılar)

- [x] 6. Satır içi sınav kartları (Faz 3 öncesi): ayrı form rotaları kaldırıldı; `onBlur` ile kayıt, `+ Sınav ekle`, yeni derse Vize %40 + Final %60 (`createWithDefaults`)

**Kabul:** Aşağıdaki örneklerde testler geçer; ekran sonucu doğru gösterir.

### Kabul örnekleri (geçme 60, final alt sınırı 50)
1. **Veri Yapıları** — Vize %40 = 55; Final %60; Bütünleme (Final ağırlığını alır).
   - Final boş: mevcut ortalama 55, "Henüz belli değil", "Finalden en az 63,33" (`(60−22)/0,60`).
   - Final = 40: ortalama 46, "Kaldı", "Bütünlemeden en az 63,33".
   - Bütünleme = 70: ortalama 64 (`55·0,40 + 70·0,60`), "Geçti".
2. **Algoritma Analizi** — Vize %40 = 90; Final %60 = 45; bütünleme yok. Ortalama 63, ancak Final 45 < 50: "Kaldı", baraj uyarısı.
3. **Veritabanı Sistemleri** — Vize %30 = 65; Ödev %10; Final %60 = 50.
   - Ödev boş: girilen ağırlık (%90) üzerinden mevcut ortalama 55 (`49,5/0,90`), "Henüz belli değil".
   - Ödev = 100: ham ortalama 59,5 → 60 ≥ 60 ve Final 50 ≥ 50: "Geçti".

## Faz 3 — Devamsızlık Takipçisi
Kurallar: `ARCHITECTURE.md` → "Devamsızlık Kuralları".
- [x] 1. `core/attendance`: teori/uygulama limiti, kalan hak, durum/eşik (`calculateAttendance`), metinler + birim testler
- [x] 2. Yerel takvim günü yardımcıları (`dates`) ve `validateAbsence` (tür kilidi) + testler
- [x] 3. Migration 0003 (`semesterWeeks`, `practiceAbsenceLimitPercent`), yedek v3 (`from: 2` adımı, `fixtures/backups/v3.json`), ders formu alanları
- [x] 4–7. `features/attendance`: `useAttendance`, özet kartı, kayıt listesi, ekleme formu, ders detayına entegrasyon

**Kabul:** Limit ders başına ayarlanabilir; kalan hak doğru hesaplanır.

## Faz 4 — Pomodoro (Zaman Damgalı + Bildirimli)
Kurallar: `ARCHITECTURE.md` → "Pomodoro".
- [x] 1–2. `core/pomodoro`: zaman damgalı durum makinesi (başlat/duraklat/devam/iptal), serileştirme, hazır/özel süre, günlük sayaç + testler
- [x] 3. `MetaRepository` (`pomodoro.active`, yedeğe girmez); `completedAt = endAt` kuralı
- [x] 4. `expo-notifications` (yerel bildirim, Android kanalı, izin reddi toleransı); `features/*` arası lint yasağı genişletildi
- [x] 5–7. `usePomodoro` (`AppState` ile yeniden hesap), süre/ders seçici, sayaç ekranı, Pomodoro sekmesi
- [ ] Cihazda doğrulama: aşağıdaki kontrol listesi

**Kabul:** Uygulama arka plandayken sayaç kaymaz, bitişte bildirim gelir.

## V2'ye Ertelenenler
- Supabase sync
- Web çıktısı
- AGNO / harf notu
- Pomodoro istatistik ve grafikleri
- Tema, widget

## Dağıtım Notu
Önce Android; iOS (Apple 99$/yıl) sonra.
