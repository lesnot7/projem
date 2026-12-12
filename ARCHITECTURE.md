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
  "exportedAt": "ISO-8601",
  "appVersion": "x.y.z",
  "data": {
    "courses": [], "gradeComponents": [], "absences": [],
    "focusSessions": [], "settings": {}
  }
}
```
- İçe aktarma: `schemaVersion` kontrolü → eskiyse migrate → tek transaction'da yaz.
- Soft-delete kayıtlar da yedeklenir (sync uyumu).
- Gelecekteki sürümden yedek reddedilir (kullanıcıya uyarı).

## Sync Hazırlığı (V2)
UUID + `updatedAt` + `deletedAt` sayesinde Supabase senkronizasyonu sonradan şema değişmeden eklenebilir.

## Klasör Ağacı
```
app/                      Expo Router
  (tabs)/                 courses, calculator, absences, focus, settings
src/
  core/                   Saf TS iş mantığı + testleri
    grading/
    attendance/
    pomodoro/
  data/
    db.ts
    migrations/
    repositories/         Arayüzler + SQLite implementasyonu
    backup/               export/import + schemaVersion
  features/<modül>/       Hook'lar, modüle özel bileşenler
  ui/                     Ortak bileşenler, useResponsiveLayout
  types/
```

## Katman Kuralları
- `app` → `features` → `core` / `data`. `core` bağımsızdır.
- Repository arayüzü sayesinde depolama (SQLite → web/bulut) tek katmanda değiştirilebilir.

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
