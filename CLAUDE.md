# Proje Kuralları

Öğrenci uygulaması (V1): Geçme Hesaplayıcı, Devamsızlık Takipçisi, Pomodoro. Çevrimdışı, yerel depolamalı, telefon + tablet.

## Oturum Başlangıcı
- Her oturumda ÖNCE `ROADMAP.md` oku; aktif fazı ve sıradaki görevi belirt.
- Mimari/veri modeli soruları için `ARCHITECTURE.md` esastır.

## Stack
- React Native + Expo (managed) + Expo Router + TypeScript (strict) + expo-sqlite.

## Katman Kuralları
- İş mantığı (not hesabı, devamsızlık limiti, pomodoro zaman hesabı) UI'dan bağımsız **saf TS** dosyalarında tutulur (`src/core/`). React, expo-* veya DB import etmez. Jest ile test edilir.
- Veritabanına yalnızca **Repository arayüzleri** üzerinden erişilir (`src/data/repositories/`). Ekran ve hook'lar SQL görmez.
- Ekranlar ince tutulur: sunum + hook çağrısı.
- Bağımlılık yönü: `app` → `features` → `core` / `data`. `core` hiçbir katmana bağlı değildir.

## Veri Kuralları
- Her tabloda zorunlu: `id` (UUID), `updatedAt`, `deletedAt` (soft delete).
- Fiziksel `DELETE` yok; silme = `deletedAt` set etmek.
- Şema değişikliği = yeni migration + `schemaVersion` artışı + yedek formatı uyumu.

## Pomodoro Kuralı
- Sayaç `setInterval` sayımına güvenmez; **bitiş zaman damgası** ile çalışır.
- Bildirim: `expo-notifications` (yerel).

## UI
- Telefon + tablet için esnek layout (genişliğe göre sütun sayısı).

## Kapsam Disiplini
- V2 listesindeki işler (Supabase sync, Web, AGNO) V1'de yapılmaz.

## İş Akışı
- Faz görevi bitince `ROADMAP.md`'de işaretle.
- Çalışan her özellikten sonra commit hatırlat.

## Test ve Kalite
- `src/core/` altındaki her fonksiyon için birim test zorunlu.
- Commit öncesi `tsc --noEmit` ve test/lint geçmeli.
- Commit mesajı: Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`).

## Gizlilik ve Güvenlik
- Kullanıcı verisi yalnızca cihazda kalır; V1'de ağ isteği yok.
- `.env`, keystore, sertifika dosyaları repoya girmez (`.gitignore`).

## Edge-Case Kuralları
- Tarih/saat UTC ISO-8601 saklanır; gösterimde yerel saate çevrilir.
- Notlar 0–100 aralığında doğrulanır; ağırlık toplamı 100 değilse uyarı verilir.
- JSON içe aktarmadan önce otomatik yedek alınır; hatada transaction geri alınır.
