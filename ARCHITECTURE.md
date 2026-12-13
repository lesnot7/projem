# Mimari

## Veri Modeli (SQLite, `courses` merkezli)
Tüm tablolarda: `id` (UUID), `updatedAt`, `deletedAt` (soft delete). `createdAt` opsiyonel.

| Tablo | Alanlar |
|---|---|
| `courses` | name, term, weeklyHours, theoryHours, practiceHours, absenceLimitPercent, passingGrade, finalMinGrade |
| `grade_components` | courseId→courses, name (Vize/Final/Ödev), weight, score (nullable) |
| `absences` | courseId→courses, date, hours, type (theory/practice), note |
| `focus_sessions` | courseId→courses (nullable), startedAt, plannedEndAt, completedAt (nullable), durationMin, type (work/break) |
| `settings` | key, value (pomodoro süreleri vb.) |
| `meta` | schemaVersion |

İlişkiler: `grade_components`, `absences` ve `focus_sessions` derse bağlıdır. Ders soft-delete edilince bağlı kayıtlar arayüzde gizlenir.

## JSON Yedek Formatı
```json
{
  "schemaVersion": 1,
  "exportedAt": "ISO-8601 (UTC, milisaniyeli, Z)",
  "appVersion": "x.y.z",
  "data": {
    "courses": [], "gradeComponents": [], "absences": [],
    "focusSessions": [], "settings": []
  }
}
```
- Her tablo **tam satırlar** dizisidir (`id`, `createdAt`, `updatedAt`, `deletedAt` dahil). `settings` de satır dizisidir (anahtar→değer haritası değil); böylece `updatedAt`/`deletedAt` korunur ve birleştirme mümkün olur.
- Soft-delete kayıtlar da yedeklenir (sync uyumu).
- `schemaVersion`, veritabanı şema sürümüyle aynıdır (`LATEST_SCHEMA_VERSION`). **Şema değişikliği = yeni migration + `schemaVersion` artışı + `core/backup/migrate.ts`'e `{ from: N, migrate }` adımı.** Yeni tablo `data/backup/tables.ts` ve `core/backup/rowSpecs.ts`'e eklenmezse testler kırılır (şema uyum bekçisi).

### İçe aktarma akışı
1. **Doğrulama** (`core/backup/parseBackup`, saf TS; hiçbir şey yazmaz): boyut sınırı → JSON → biçim → sürüm → satırlar. **Gelecekteki sürümden yedek reddedilir**, eski sürüm migrate zincirinden geçer. Alan tipleri/aralıkları, tekrar eden `id`/ayar anahtarı ve yetim `courseId` reddedilir; bilinmeyen alanlar atılır.
2. **Otomatik yedek:** mevcut veri boş değilse `Paths.document/auto-backups/otomatik-yedek-<UTC>.json` olarak yazılır, en yeni 5 tutulur. Yazılamazsa içe aktarma başlamaz.
3. **Birleştirme (tek transaction):** satırlar orijinal `id`/`createdAt`/`updatedAt`/`deletedAt` ile yazılır (repository `create`/`update` yolu kullanılmaz). Yerelde yoksa eklenir; varsa yalnızca yedekteki `updatedAt` **daha yeniyse** üzerine yazılır (eşitlikte yerel kalır). `settings` için `key` eşleşir ve yerel `id` korunur. **Fiziksel `DELETE` yoktur**; yedekte olmayan yerel kayıtlar korunur, silmeler `deletedAt` ile yayılır. Sonunda silinmiş dersin altında canlı kalan kayıtlar gizlenir (kaskad kuralı).
4. Herhangi bir hatada transaction geri alınır. Aynı yedeği tekrar yüklemek veriyi değiştirmez (idempotent).

Bilinen sınır: eski bir yedeği yüklemek, yedekten sonra eklenen kayıtları silmez.

## Sync Hazırlığı (V2)
UUID + `updatedAt` + `deletedAt` sayesinde Supabase senkronizasyonu sonradan şema değişmeden eklenebilir.

## Klasör Ağacı
```
app/                      Expo Router
  (tabs)/                 courses, calculator, absences, focus, settings
src/
  core/                   Saf TS iş mantığı + testleri
    courses/              Ders doğrulama (validateCourse)
    backup/               Yedek biçimi: build, parse/doğrulama, sürüm migrate
    grading/
    attendance/
    pomodoro/
  data/
    db.ts
    transaction.ts        runInTransaction (BEGIN / SAVEPOINT, kök çağrılar sıralı)
    migrations/
    repositories/         Arayüzler + SQLite implementasyonu
    backup/               Dışa/içe aktarma, birleştirme, otomatik yedek, BackupService
  features/<modül>/       Hook'lar, modüle özel bileşenler (courses, backup)
  ui/                     Ortak bileşenler, useResponsiveLayout, useBottomInset
  types/                  Paylaşılan varlık tipleri (salt tip)
```

## Katman Kuralları
- `app` → `features` → `core` / `data`. `core` bağımsızdır.
- Repository arayüzü sayesinde depolama (SQLite → web/bulut) tek katmanda değiştirilebilir.
- `core`, `src/types` altındaki **salt tip** tanımlarını import edebilir (çalışma zamanı kodu yok); başka hiçbir katmanı edemez.
- Transaction gereken işlemler `runInTransaction(db, async (tx) => …)` kullanır ve repository'leri/SQL'i `tx` üzerinden çağırır. İç içe çağrı `SAVEPOINT` olur.
- Hook ve ekranlar SQL görmez: yedekleme gibi çok tablolu işler `data` katmanındaki bir servis arayüzü (`BackupService`) üzerinden yapılır.

## Pomodoro
Başlangıçta `plannedEndAt` kaydedilir; kalan süre `plannedEndAt - now` ile hesaplanır. Arka plana geçişte sayaç kaymaz; bitişte yerel bildirim tetiklenir.

## Tablet/Telefon
`useResponsiveLayout` genişliğe göre tek/çift sütun döner; ekranlar bu hook'a göre düzenlenir.

## Hata ve Edge-Case Yönetimi
- **Zaman:** Tüm zaman damgaları UTC ISO-8601; saat dilimi dönüşümü yalnızca UI'da.
- **Doğrulama:** `core` katmanı giriş doğrular (not 0–100, ağırlık toplamı, saat ≥ 0) ve açık hata/sonuç tipi döner.
- **İçe aktarma güvenliği:** Önce mevcut verinin otomatik yedeği, sonra tek transaction; hata olursa geri al.
- **Boş ağırlık/not:** Eksik (`null`) not hesabı bozmaz; "henüz girilmedi" olarak ele alınır.

## Gizlilik
V1'de sunucu/ağ yok; veri yalnızca cihazdadır. Yedek dosyasını paylaşmak kullanıcının kontrolündedir.
