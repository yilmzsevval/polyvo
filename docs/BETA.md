# Beta: abonelikler ve test sürümleri

Bu belge, Polyvo'nun TestFlight (iOS) ve Google Play iç test (Android) sürümlerini çıkarmak ve
Plus / Pro aboneliklerini satmak için gereken kurulumu anlatır. Kod tarafı hazır; burada kalanlar
mağaza hesapları ve panellerdeki ayarlar.

## Nasıl çalışır

```
Uygulama ──satın alma──▶ App Store / Google Play
    │                          │
    └── RevenueCat SDK ◀───────┘   (makbuzu RevenueCat doğrular)
                 │
                 └─ webhook ─▶ Supabase Edge Function `revenuecat-webhook`
                                  └─▶ profiles.plan = free | plus | pro
                                        └─▶ Mia: günlük süre + model (Haiku / Sonnet)
```

- Uygulama RevenueCat'e Supabase kullanıcı kimliğiyle giriş yapar (`lib/purchases.ts`), böylece
  abonelik hesaba bağlıdır ve başka cihazda da açılır.
- Satın alma anında uygulama planı RevenueCat'ten okur (`lib/plan.tsx`); sunucudaki plan birkaç
  saniye içinde webhook ile güncellenir. Mia sunucudaki planı kullanır, kullanıcı planını kendisi
  değiştiremez.
- İptal edilen abonelik dönem sonuna kadar açık kalır; `EXPIRATION` gelince plan Free'ye döner.
- Her webhook `billing_events` tablosuna yazılır (destek ve hata ayıklama için).
- Ödeme ekranı: `app/paywall.tsx` (Profil › Planları gör). Mağaza fiyatları yüklenemezse onaylı
  fiyatları gösterir: Plus 5,99 $/ay, 34,99 $/yıl; Pro 11,99 $/ay, 79,99 $/yıl.

## Ürün kimlikleri (mağazalarda aynen böyle açılmalı)

| Plan | App Store (abonelik grubu "Polyvo") | Google Play (abonelik : temel plan) | Fiyat (ABD / TR) |
|---|---|---|---|
| Plus aylık | `polyvo_plus_monthly` | `polyvo_plus` : `monthly` | 5,99 $ / 129,99 TL |
| Plus yıllık | `polyvo_plus_yearly` | `polyvo_plus` : `yearly` | 34,99 $ / 799,99 TL |
| Pro aylık | `polyvo_pro_monthly` | `polyvo_pro` : `monthly` | 11,99 $ / 299,99 TL |
| Pro yıllık | `polyvo_pro_yearly` | `polyvo_pro` : `yearly` | 79,99 $ / 1.999,99 TL |

- Yıllık planlara 7 gün ücretsiz deneme (App Store: "Introductory Offer", Play: temel plana teklif).
- App Store'da Pro abonelikleri grupta Plus'ın üstünde (daha yüksek seviye) olmalı; böylece
  Plus'tan Pro'ya geçiş "yükseltme" sayılır.
- Kimliklerde `plus` / `pro` ve `monthly` / `yearly` geçmesi yeterli; uygulama ve webhook planı
  buradan da çıkarır.

## RevenueCat ayarları

1. Proje oluştur, iOS uygulaması (bundle id `com.polyvo.app`) ve Android uygulaması (paket
   `com.polyvo.app`) ekle. App Store için "In-App Purchase Key", Play için servis hesabı JSON'u
   istenir; RevenueCat ekranındaki adımları izle.
2. **Entitlements:** `plus` ve `pro`. Plus ürünlerini `plus`'a, Pro ürünlerini `pro`'ya bağla.
3. **Offerings:** `default` (Current). Dört paket, özel kimlikle: `plus_monthly`, `plus_yearly`,
   `pro_monthly`, `pro_yearly`; her birine iki mağazadaki karşılık gelen ürünü ekle.
4. **Integrations › Webhooks:**
   - URL: `https://uuzxbfbonvrjulojrpwb.supabase.co/functions/v1/revenuecat-webhook`
   - Authorization header: veritabanında `private.app_secrets` tablosundaki
     `revenuecat_webhook_auth` değeri (repoya yazılmaz; proje dosyalarında ayrıca verildi).
   - Kaydettikten sonra "Send test event" ile dene; `billing_events` tablosunda `TEST` satırı görünmeli.
5. **API keys:** `appl_...` ve `goog_...` anahtarlarını `.env` içine yaz:
   ```
   EXPO_PUBLIC_REVENUECAT_APPLE_KEY=appl_...
   EXPO_PUBLIC_REVENUECAT_GOOGLE_KEY=goog_...
   ```
   Bunlar herkese açık SDK anahtarlarıdır. Gizli (secret) RevenueCat anahtarı uygulamaya girmez.

## Test sürümleri (EAS)

`eas.json` üç profil içerir:

| Profil | Ne için | Dağıtım |
|---|---|---|
| `development` | Geliştirme sürümü (ses tanıma + satın alma, Expo Go yerine) | Cihaza doğrudan |
| `preview` | Hızlı iç deneme (Android APK) | Bağlantıyla |
| `production` | TestFlight ve Play iç test | `--auto-submit` ile mağazaya |

İlk sefer (bilgisayarda bir kez, Apple ve Google girişleri burada sorulur):

```bash
npx eas-cli@latest login
npx eas-cli@latest init            # Expo projesini oluşturur, app.json'a projectId yazar
npm run build:beta                 # iOS + Android üretim sürümü, ardından mağazalara gönderim
```

- iOS: EAS sertifikaları kendisi oluşturur; `eas submit` App Store Connect'te uygulama kaydı
  yoksa açar ve sürümü TestFlight'a yükler. Dahili test kullanıcıları hemen deneyebilir.
- Android: Google, **ilk** sürümün Play Console'a elle yüklenmesini ister. İlk `.aab` dosyasını
  EAS sayfasından indirip Play Console › Test › Dahili test › Yeni sürüm'e yükle; sonrakiler
  `--auto-submit` ile otomatik gider (`releaseStatus: draft`, yayına almak için Play Console'da
  "İncelemeye gönder / yayınla" de; uygulama ilk incelemeden geçince `completed` yapılabilir).
- Sürüm numaraları EAS sunucusunda tutulur ve her üretim derlemesinde artar.
- `ITSAppUsesNonExemptEncryption: false` sayesinde TestFlight şifreleme sorusu sorulmaz.

## Sandbox ile test

- iOS: App Store Connect › Kullanıcılar › Sandbox test hesabı aç; TestFlight sürümündeki satın
  almalar ücretsizdir ve yenileme hızlandırılmıştır.
- Android: Play Console › Ayarlar › Lisans testi'ne test e-postalarını ekle.
- Sandbox satın almaları da planı açar (beta test için). Yayından sonra yalnız kayda almak için
  Edge Function sırrı `REVENUECAT_IGNORE_SANDBOX=true` yapılabilir.

## Yayından önce eksikler

- Gizlilik politikası sayfası (App Store ve Play zorunlu tutar). Ödeme ekranı
  `EXPO_PUBLIC_PRIVACY_URL` adresine, yoksa `https://polyvo-app.netlify.app/privacy.html`'e bağlanır.
- Hesap silme seçeneği (App Store kuralı 5.1.1(v): hesap açılan uygulamada silme de olmalı).
