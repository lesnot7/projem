# Mimari

## Veri Modeli (SQLite, `courses` merkezli)
Tüm tablolarda: `id` (UUID), `updatedAt`, `deletedAt` (soft delete). `createdAt` opsiyonel.

| Tablo | Alanlar |
|---|---|
| `courses` | name, term, weeklyHours, theoryHours, practiceHours, absenceLimitPercent, semesterWeeks (varsayılan 14), practiceAbsenceLimitPercent (null = genel limit), passingGrade, finalMinGrade |
| `grade_components` | courseId→courses, name (Vize/Final/Ödev), weight, score (nullable), **kind** (`regular`\|`final`\|`makeup`, NOT NULL DEFAULT `regular`, CHECK; migration 0002) |
| `absences` | courseId→courses, date, hours, type (theory/practice), note |
| `focus_sessions` | courseId→courses (nullable), startedAt, plannedEndAt, completedAt (nullable), durationMin, type (work/break) |
| `settings` | key, value (pomodoro süreleri vb.) |
| `meta` | schemaVersion, lastExportedAt (cihaza özgü; yedeğe girmez, birleştirme/restore etkilemez) |

İlişkiler: `grade_components`, `absences` ve `focus_sessions` derse bağlıdır. Ders soft-delete edilince bağlı kayıtlar arayüzde gizlenir.

## JSON Yedek Formatı
```json
{
  "schemaVersion": 3,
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
- **Altın dosyalar** (`fixtures/backups/v<N>.json`): her şema sürümünün gerçek dışa aktarma çıktısı, bir kez dondurulur; **asla elle düzenlenmez veya yeniden üretilmez**. `golden.test.ts` her sürüm için dosyanın varlığını, her eski sürüm için migrate adımını, dosyaların güncel sürüme taşınıp temiz kuruluma birebir yüklendiğini ve güncel dosyanın satır anahtarlarının `BACKUP_TABLES` sütunlarıyla aynı olduğunu doğrular. Şema değişikliğinde: önce mevcut sürümün dosyası repoda durur, migration + `schemaVersion` artışı + `migrate` adımı eklenir, sonra `GOLDEN_WRITE=1 npx jest golden -t "altın dosyasını üretir"` yeni sürümün dosyasını üretir. Hata düzeltmesi = yeni sürüm + migrate adımı.

### İçe aktarma akışı
1. **Doğrulama** (`core/backup/parseBackup`, saf TS; hiçbir şey yazmaz): boyut sınırı → JSON → biçim → sürüm → satırlar. **Gelecekteki sürümden yedek reddedilir**, eski sürüm migrate zincirinden geçer. Alan tipleri/aralıkları, tekrar eden `id`/ayar anahtarı ve yetim `courseId` reddedilir; bilinmeyen alanlar atılır.
2. **Otomatik yedek:** mevcut veri boş değilse `Paths.document/auto-backups/otomatik-yedek-<UTC>.json` olarak yazılır, en yeni 5 tutulur. Yazılamazsa içe aktarma başlamaz. **Aynı içerik tekrar yazılmaz:** en son otomatik yedeğin `data`'sı (`exportedAt` hariç) ve `schemaVersion` mevcut veriyle aynıysa yeni dosya oluşturulmaz (`autoBackupDedupe.ts`; okuma/ayrıştırma hatasında yine yedek alınır). **Liste ve geri yükleme:** Ayarlar > Yedekleme'de "Otomatik yedekler" bölümü (en yeni önce; yerel tarih/saat + boyut, boşsa boş durum mesajı). `BackupFileStore.listAutoBackups/readAutoBackup` ve `BackupService.listAutoBackups/readAutoBackup/restoreAutoBackup`; dosya adı `core/backup/isAutoBackupName` kalıbıyla doğrulanır (yol ayracı içeren ad okutulamaz), metin `restoreFromText` ile aynı `parseBackup` doğrulamasından geçer (bozuk dosya → hata, veri değişmez). Geri yükleme onay penceresi üzerine yazma uyarısı verir ve İptal / Birleştir / Yedeğin haline döndür sunar; önce mevcut verinin yeni otomatik yedeği alınır (geri alınabilir). İşlemler `useBackup` kilidinden (`busy` + sekme/geri engeli) geçer; her işlemden sonra liste yenilenir. Otomatik yedeği paylaşmak "Son yedek" zamanını değiştirmez.
3. **Yazma (tek transaction), iki mod:** satırlar orijinal `id`/`createdAt`/`updatedAt`/`deletedAt` ile yazılır (repository `create`/`update` yolu kullanılmaz). **`merge` (Birleştir):** yerelde yoksa eklenir; varsa yalnızca yedekteki `updatedAt` **daha yeniyse** üzerine yazılır. Eşitlikte `unchanged`, yerel daha yeniyse `keptLocal` sayılır (ikisinde de yerel kalır). **`restore` (Yedeğin haline döndür):** yedekteki satır `updatedAt`'e bakmadan kazanır (sütunlar zaten aynıysa `unchanged`); yedekte karşılığı olmayan canlı yerel satırlar soft-delete edilir (`hidden`). Ekran onayda İptal / Birleştir / Yedeğin haline döndür sunar; otomatik yedek (2. adım) her iki modda alınır. `settings` için `key` eşleşir ve yerel `id` korunur. **Fiziksel `DELETE` yoktur**; `merge`'de yedekte olmayan yerel kayıtlar korunur, silmeler `deletedAt` ile yayılır. Sonunda silinmiş dersin altında canlı kalan kayıtlar gizlenir (kaskad kuralı).
4. Herhangi bir hatada transaction geri alınır. Aynı yedeği tekrar yüklemek veriyi değiştirmez (idempotent).

Bilinen sınır: `merge` modunda eski bir yedeği yüklemek, yedekten sonra eklenen veya silinen kayıtları geri almaz; bunun için `restore` modu kullanılır (gizlenen kayıtlar fiziksel silinmez, otomatik yedekte durur).

### Dışa aktarma
Dosya adı yerel tarih/saatle (`ogrenci-yedek-YYYY-AA-GG_SS-dd-ss.json`; `core/backup/exportFileName`). Geçici paylaşım kopyası hemen silinmez (Android alıcı sonradan okuyabilir), sonraki dışa aktarmada temizlenir. `shareAsync` iptal ile gönderimi ayırt edemez: "Yedek paylaşıma hazırlandı" ve `meta.lastExportedAt` pencere kapanınca yazılır (kabul edilen platform sınırı). Seçilen dosya `backupSizeError` ile okunmadan boyut kontrolünden geçer (40 MB).

## Sync Hazırlığı (V2)
UUID + `updatedAt` + `deletedAt` sayesinde Supabase senkronizasyonu sonradan şema değişmeden eklenebilir.

## Klasör Ağacı
```
app/                      Expo Router
  (tabs)/                 Dersler | Pomodoro | Ayarlar (yedekleme Ayarlar'da)
  course/[id]             Ders detayı: sonuç özeti, Notlar, (Faz 3) Devamsızlık (CourseDetail + GradingSection `app/` rotasında birleşir)
  course/[id]/edit        Ders düzenleme formu
  course/new              Yeni ders
src/
  core/                   Saf TS iş mantığı + testleri
    courses/              Ders doğrulama (validateCourse)
    numbers/              parseNumber (virgül kabul), formatNumber (virgülle yaz), yüzde aralığı tek kaynak (isPercent)
    errors/               errorMessage
    backup/               Yedek biçimi: build, parse/doğrulama, sürüm migrate, dosya adı, boyut sınırı, "son yedek" metni
    grading/              Not hesabı (Faz 2): ağırlıklı ortalama, yuvarlama, durum, hedef, kind doğrulaması; arayüz kuralları:
                          componentRules (açık türler, silme kaskadı, not girdisi), componentForm (ad önerisi, form doğrulama),
                          warningMessages (tüm GradeWarningCode → Türkçe), resultText (durum/ortalama/"en az X" metinleri)
    attendance/           Devamsızlık (Faz 3): limit/kalan hak/durum (calculateAttendance), yerel takvim günü yardımcıları (dates),
                          form doğrulama (validateAbsence, allowedAbsenceTypes), Türkçe metinler (resultText)
    pomodoro/             Zamanlayıcı durum makinesi (Faz 4): start/pause/resume/cancel, kalan süre ve bitiş zaman damgasından, durum (de)serileştirme,
                          hazır/özel süre doğrulama, günlük sayaç (yerel gün), formatClock
  data/
    db.ts
    transaction.ts        runInTransaction (BEGIN / SAVEPOINT, kök çağrılar sıralı)
    migrations/
    repositories/         Arayüzler + SQLite implementasyonu
    backup/               Dışa/içe aktarma (merge/restore), otomatik yedek, son yedek zamanı (meta), BackupService
  features/<modül>/       Hook'lar, modüle özel bileşenler (courses, backup, grading, attendance, pomodoro)
  features/shared/        Özellikler arası ortak kod: RepositoryProvider, useUnsavedChangesGuard, testUtils/mockExpoRouter
  ui/                     Ortak bileşenler (Button, TextField, ActionFooter: sabit alt çubuk), useResponsiveLayout,
                          useBottomInset, useScrollIntoView (+ saf scrollTargetY: odaktaki alan klavyenin üstünde)
  types/                  Paylaşılan varlık tipleri (salt tip)
fixtures/backups/         Altın yedek dosyaları (v<N>.json), değiştirilmez
```

## Katman Kuralları
- `app` → `features` → `core` / `data`. `core` bağımsızdır.
- **Özellikler birbirine bağlanmaz** (`features/courses` ↔ `features/backup` ↔ `features/grading`; ders detayına içerik `children` ile `app/` rotasında verilir); ortak kod `features/shared`'dadır. ESLint `no-restricted-imports` ile zorunlu kılınır.
- Repository arayüzü sayesinde depolama (SQLite → web/bulut) tek katmanda değiştirilebilir.
- `core`, `src/types` altındaki **salt tip** tanımlarını import edebilir (çalışma zamanı kodu yok); başka hiçbir katmanı edemez.
- Transaction gereken işlemler `runInTransaction(db, async (tx) => …)` kullanır ve repository'leri/SQL'i `tx` üzerinden çağırır. İç içe çağrı `SAVEPOINT` olur.
- Hook ve ekranlar SQL görmez: yedekleme gibi çok tablolu işler `data` katmanındaki bir servis arayüzü (`BackupService`) üzerinden yapılır.

## Not Hesabı Kuralları (Faz 2, V1 — sabit)
Örnekler ve kabul testleri `ROADMAP.md` Faz 2'dedir.

**Bileşen türü (`kind`):** `regular` | `final` | `makeup` (bütünleme). Derste en fazla 1 `final` ve 1 `makeup` olur; `makeup` eklemek için derste `final` bulunmalıdır. `makeup` ayrı ağırlık taşımaz (saklanan `weight` 0'dır, ağırlık toplamı kontrolüne katılmaz); girilmişse hesapta ve baraj kontrolünde `final`'in yerine geçer ve onun ağırlığını devralır. Ayrı baraj veya not tavanı yoktur. Bileşen başına tek not girilir (çoklu ödev/quiz ise kullanıcı ortalamasını girer). Not `null` = girilmedi, `0` = sıfır not; üçüncü durum (muaf/katılmadı) yoktur.

**`kind` yaşam döngüsü:** `kind` oluşturulurken verilir ve **değiştirilemez** (repository `update` reddeder); yanlışsa bileşen silinip yeniden eklenir. `Final` silinirken bağlı `makeup` da aynı işlemde soft-delete edilir (onay penceresi bunu belirtir). "En fazla 1 final / 1 makeup" kuralı form ve `core` doğrulamasındadır, **veritabanında benzersiz indeks yoktur**: iki cihazda eklenen ikinci `final`, `merge` içe aktarmasını hataya düşürmesin diye. Yine de birden fazla `final`/`makeup` gelirse hesap en son güncellenen satırı kullanır ve uyarı gösterir. `makeup` girilmişse `final`'den düşük olsa bile her koşulda yerine geçer.

**Repository kuralları (`GradeComponentRepository`, hata tipi `ComponentRuleError` + `code`, Türkçe mesaj `core/grading/errorMessages`):** `create` kontrol + eklemeyi tek transaction'da yapar: derste ikinci `final`/`makeup` (`DUPLICATE_FINAL`/`DUPLICATE_MAKEUP`), `final` yokken `makeup` (`MAKEUP_WITHOUT_FINAL`) ve aralık dışı not/ağırlık (`INVALID_SCORE`/`INVALID_WEIGHT`) reddedilir; yalnızca yeni satırın doğurduğu ihlaller sayılır (merge'den kalan yinelenen `final`, `regular` eklemeyi engellemez). `makeup` ağırlığı her zaman `0` saklanır (create ve update'te sessizce). `update` yalnızca verilen `weight`/`score` aralığını doğrular (yinelenen `final` olan derste de not girilebilir); `kind` (`KIND_IMMUTABLE`) ve `courseId` (`COURSE_IMMUTABLE`) farklı bir değerle değiştirilemez. `final` soft-delete edilince, derste başka aktif `final` kalmadıysa aktif `makeup` aynı transaction'da, aynı zaman damgasıyla soft-delete edilir. Yedek içe aktarma (`importBackup`, `restore` modu dahil) ham SQL yazdığı için bu kurallardan etkilenmez; "Yedeğin haline döndür" yedekte olmayan `final`'i gizlediğinde `makeup` yetim kalabilir, hesap motoru bunu `MAKEUP_WITHOUT_FINAL` uyarısıyla tolere eder.

**Eski veriden `kind` çıkarımı:** migration 0002 ve yedek v1→v2 adımı, adı "Final" olan bileşeni `final`, diğerlerini `regular` yapar (`core/grading/kind.isFinalName`: büyük/küçük harf, baştaki/sondaki boşluk önemsiz; Türkçe İ/ı/I harfleri `i` sayılır; `toLocaleLowerCase('tr-TR')` motora bağlı olduğundan kullanılmaz). Migration `updatedAt`'i değiştirmez (çıkarım, kullanıcı düzenlemesi değildir). Aynı derste birden çok "Final" adlı satır varsa hepsi `final` olur.

**Ortalama ve yuvarlama:** ara işlemlerde yuvarlama yoktur. Nihai ağırlıklı ortalama tam sayıya **yarımdan yukarı** yuvarlanır (59,5 → 60; 59,49 → 59) ve `passingGrade` ile bu yuvarlanmış değer karşılaştırılır. Kayan nokta hatası sınırı bozmasın diye ham ortalama önce 9 ondalığa yuvarlanır. Baraj karşılaştırması yuvarlanmamış etkin final notuyla yapılır. Derse özel yuvarlama V2'dir.

**Geçme koşulu:** `yuvarlanmışOrtalama >= passingGrade` **ve** (varsa) `etkinFinalNotu >= finalMinGrade`. Etkin final = girilmişse `makeup`, değilse `final`. Bütünleme aynı barajı kullanır (yeni sütun yok).

**Durum:** Geçti / Kaldı / Henüz belli değil (girilmemiş bileşen varken ya da ağırlık toplamı 100 değilken). Girilmemiş bileşen varken "mevcut ortalama" yalnızca girilmiş bileşenlerin ağırlıklı ortalamasıdır (girilen ağırlığa bölünür).

**"En az kaç almalısın":** doğrudan `passingGrade` üzerinden hesaplanır (yuvarlama payı düşülmez) ve `finalMinGrade` varsa `max(hedef, finalMinGrade)` alınır. Final dışındaki girilmemiş bileşenler hedef hesabında `0` varsayılır ve "Girilmemiş diğer bileşenler 0 varsayıldı" uyarısı gösterilir. Final girilmiş ve ders kalınmışsa "Bütünlemeden en az X almalısın" da gösterilir. **Hedef > 100** ise aktif sınava göre "Finalden/Bütünlemeden 100 alsan bile geçemezsin"; **hedef ≤ 0** ise varsa `finalMinGrade` gösterilir, baraj yoksa "Geçme notunu şimdiden garantiledin" yazılır.

**Arayüz (satır içi kartlar):** Ayrı ekleme/düzenleme formu yoktur; ders detayında her sınav düzenlenebilir bir karttır (ad, ağırlık %, not 0–100, sil ikonu). Alanlar yerel taslakta tutulur ve **odaktan çıkınca** (`onBlur`) doğrulanıp `GradeComponentRepository.update` ile kaydedilir (`useInlineComponent`); geçersiz taslak yazılmaz, hata alanın altında kalır; sonuç kartı her kayıttan sonra yenilenir. `+ Sınav ekle` tür seçimini **yalnızca eklerken** yapar (`availableKinds`; yalnızca Normal eklenebiliyorsa menü açılmaz) ve DB'ye varsayılan adlı boş satır yazar (`defaultNewName`: Sınav / Final / Bütünleme; ağırlık 0, not boş); yeni kartın adı odaklanır ve seçilir. Klavye: ders detayı `useRevealFocused` (`src/ui`) ile odaktaki alanı `measureInWindow` farkıyla ölçüp görünür tutar (iç içe `onLayout` toplanmaz); kartlar alanlarını `RevealField` ile bağlar, sağlayıcı yoksa no-op. Odak, klavye açılışı, görünür alan ve içerik boyu değişince (yeni kart) yeniden ölçülür; iOS'ta klavye yüksekliği alt boşluğa eklenir. Mevcut kartta tür yalnızca etiket (`kind` değişmez). `makeup` kartında ağırlık alanı yok, "Final yerine geçer" yazar, 0 saklanır. Yeni ders `createWithDefaults` ile Vize (`regular`, %40) + Final (`final`, %60) satırlarıyla, tek transaction'da oluşur; `create` bunları eklemez. Silme onayı, son `final` silinirken aktif `makeup` varsa bağlı bütünlemenin de silineceğini yazar (`deleteCascadesToMakeup`). Ekran metinlerinde "bileşen" yerine "sınav / ödev" denir. Bütünleme notu girilince hesapta geçersiz kalan Final satırı soluk gösterilir ve "(Yerine bütünleme geçerli)" yazılır; hangi satır olduğunu tek kaynak `core/grading/replacedFinalId` belirler (motorla aynı çözüm). Ortalama metni "66 (65,5 yuvarlandı)" biçimindedir. `GUARANTEED` yalnızca baraj yokken çıkar (`target.ts`: baraj varsa hedef en az baraj notudur ve normal "en az X" satırı yazılır); `UNREACHABLE` hedefinde sayı yazılmaz, uyarı gösterilir.

**Ağırlık toplamı ≠ 100:** sonuç kesin sayılmaz: durum `Henüz belli değil` (baraj altı kesin kayıp hariç), ortalama yalnızca notu girilen bileşenlerin ağırlığı üzerinden hesaplanır (yalnızca Vize %30 = 60 girildiyse ortalama 60; 18 ve "Kaldı" değil), hedef hesabı devre dışı kalır ve `WEIGHT_SUM` uyarısı toplamı taşır: toplam < 100 ise "Toplam ağırlık %30; kalan %70'i de ekleyince sonuç netleşir" (+ girilen ağırlık üzerinden hesaplandığı), toplam > 100 ise "Ağırlık toplamı %120; %100'ü geçmemeli". Tam sayılma koşulu: tüm notlar girilmiş **ve** toplam tam 100.

**Kapsam dışı:** devamsızlık/muafiyet (Faz 3), harf notu ve AGNO (V2).

## Devamsızlık Kuralları (Faz 3, V1 — sabit)
**Birim:** ders saati (haftalık saatlerle aynı). Devamsızlık satırı `absences`: `date` (yerel takvim günü, `YYYY-MM-DD`; saat içermez, bu yüzden UTC kayması yoktur), `hours` (> 0, ≤ 24, ondalık virgül), `type` (`theory`/`practice`), `note`. Eski yedeklerdeki tam ISO zaman damgası da okunur (gösterimde gün kısmı).

**Limit:** tür başına `toplam = haftalıkSaat(tür) × semesterWeeks`; `limit = floor(round9(toplam × yüzde / 100))` (kayan nokta sapması hakkı düşürmesin). Teori yüzdesi `absenceLimitPercent`; uygulama yüzdesi `practiceAbsenceLimitPercent ?? absenceLimitPercent`. Ders formunda uygulama limiti alanı yalnızca uygulama saati > 0 iken görünür (yeni derste varsayılan 20; boş = genel limit; saat 0 iken `null` kaydedilir). Dönem hafta sayısı 1–52 tam sayı, varsayılan 14 (migration 0003 mevcut derslere 14 yazar, `updatedAt` değişmez).

**Durum (tür başına ve genel):** `kullanılan > limit` → Aşıldı; `= limit` → Limit doldu (limit 0 ise hiç hak yok); `≥ %75` → Kritik; aksi Güvende. Saati olmayan tür hesaba girmez; hiç saat yoksa "Limit tanımlı değil". Genel durum iki türün kötüsüdür (Güvende < Kritik < Limit doldu < Aşıldı). Kalan hak = `max(0, limit − kullanılan)`; aşım ayrıca gösterilir.

**Arayüz:** ders detayında Notlar bölümünün altında "Devamsızlık": özet kartı (rozet + teori/uygulama satırı), kayıt listesi (yeni tarih önce, silme onaylı soft delete) ve ekleme formu. Tarih varsayılanı yerel bugündür (`localDayIso`: `toISOString` kullanılmaz); "Bugün/Dün" kısayolları ve `GG.AA.YYYY` girişi (gerçek olmayan gün, örn. 31.02, reddedilir). Saati olmayan tür (teori/uygulama 0) seçilemez; ilk açık tür seçili gelir. Yerel tarih seçici paketi eklenmedi (Expo Go uyumu).

**Kapsam dışı:** muafiyet/rapor sayımı, hafta/gün bazlı yoklama takvimi, devamsızlık bildirimi.

## Pomodoro (Faz 4, V1)
**Zaman:** sayaç `setInterval` sayımına güvenmez. Çalışırken `endAtMs = başlangıç + süre`; kalan süre her zaman `endAtMs − şimdi` (saat geri alınırsa oturum süresini aşmaz). Saniyelik tik yalnızca ekranı tazeler; `AppState` `active` olunca gerçek saatten yeniden kontrol edilir. Duraklatınca kalan süre (`remainingMs`) saklanır, devam edince `endAt = şimdi + kalan`.

**Kalıcılık:** çalışan sayaç `meta` tablosunda `pomodoro.active` (JSON; `MetaRepository`): cihaza özgü, **yedeğe girmez**, restore/merge etkilemez. "Temizlemek" = boş metin yazmak (fiziksel DELETE yok). Bozuk/eksik değer güvenle `idle` olur. Süre tercihleri `settings`'te (`pomodoro.workMin`/`breakMin`, 1–180 dk; yedeğe girer).

**Oturum kaydı (`focus_sessions`):** başlayınca satır `completedAt = null` ile yazılır. Süre dolunca `completedAt` = oturumun **gerçek bitiş zamanı** (`endAt`); uygulama kapalıyken dolsa bile açılış anı yazılmaz (gece başlayan oturum ertesi günün sayacına kaymaz). Yedek geri yüklemesi satırı gizlediyse tamamlama hatası yutulur, sayaç kapanır. İptal = satır soft-delete (istatistiği bozmaz). Bitmemiş satırlar sayılmaz. Günlük sayaç: `completedAt`'in **yerel** gününde biten çalışma oturumları (sayı + dakika); mola sayılmaz.

**Akış:** hazır süreler 25/5 ve 50/10 ya da özel (1–180 tam dakika). Aşama bitince **otomatik başlamaz**: ekran sonraki aşamayı önerir, kullanıcı başlatır. Ders etiketi opsiyonel ("Dersiz" veya `courses` listesinden; `features/pomodoro` kendi `useCourseOptions`'ı ile repository'den okur). Sayaç çalışırken süre ve ders seçimi kilitlidir.

**Bildirim (`expo-notifications`, yerel):** `Notifier` arayüzü (`scheduleEnd`, `cancelAll`) `features/pomodoro/notifier.tsx`'te; gerçek uygulama yalnızca `expoNotifier.ts`'te, `app/_layout` sağlar (testlerde no-op). Başlat/devamda bitiş anına tek bildirim kurulur; duraklat/iptalde iptal edilir. Android'de `pomodoro` kanalı (HIGH); izin ilk kullanımda istenir. **İzin reddi veya herhangi bir bildirim hatası sayacı etkilemez** (`scheduleEnd` `false` döner, fırlatmaz). Expo Go'da uzak push yoktur; yerel zamanlanmış bildirim kullanılır. Pil tasarrufu bildirimi geciktirebilir (platform sınırı).

**Lint:** `features/*` arası import yasağı `attendance` ve `pomodoro`'yu da kapsar (`eslint.config.js`).

## Tablet/Telefon
`useResponsiveLayout` genişliğe göre tek/çift sütun döner; ekranlar bu hook'a göre düzenlenir.

## Hata ve Edge-Case Yönetimi
- **Zaman:** Tüm zaman damgaları UTC ISO-8601; saat dilimi dönüşümü yalnızca UI'da.
- **Doğrulama:** `core` katmanı giriş doğrular (not 0–100, ağırlık toplamı, saat ≥ 0) ve açık hata/sonuç tipi döner.
- **İçe aktarma güvenliği:** Önce mevcut verinin otomatik yedeği, sonra tek transaction; hata olursa geri al.
- **Boş ağırlık/not:** Eksik (`null`) not hesabı bozmaz; "henüz girilmedi" olarak ele alınır.

## Gizlilik
V1'de sunucu/ağ yok; veri yalnızca cihazdadır. Yedek dosyasını paylaşmak kullanıcının kontrolündedir.
