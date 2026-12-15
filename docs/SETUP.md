# Polyvo kurulum rehberi (gerçek altyapı)

Uygulama ayarsız da açılır: `.env` yoksa **demo modunda** örnek verilerle çalışır. Gerçek hesaplar, veritabanı ve Mia'nın gerçekten konuşması için aşağıdaki adımlar gerekir. Toplam 20–30 dakika.

## 1. Supabase projesi (hesaplar + veritabanı)

1. [supabase.com](https://supabase.com) üzerinde ücretsiz hesap aç, **New project** de. Bölge olarak Avrupa (ör. Frankfurt) seç.
2. Sol menüden **SQL Editor** aç, `supabase/migrations/0001_init.sql` dosyasının tamamını yapıştır, **Run** de. Tablolar, güvenlik kuralları ve ses dosyaları için depolama alanı kurulur.
3. Proje adresi ve herkese açık (publishable) anahtar `.env` dosyasına yazıldı (Polyvo projesi: `uuzxbfbonvrjulojrpwb`). Başka bir Supabase projesine geçersen **Project Settings › API Keys** sayfasından iki değeri alıp `.env` içinde değiştir:
   ```
   EXPO_PUBLIC_SUPABASE_URL=...
   EXPO_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_...
   ```
   Bu iki değer herkese açık olabilir; veriyi satır bazlı güvenlik kuralları korur. **Secret / service_role** anahtarı ve Anthropic anahtarı bu dosyaya asla girmez.

## 2. Giriş yöntemleri

- **E-posta kodu (hemen çalışır):** Authentication › Email Templates › *Magic Link* şablonunda `{{ .Token }}` geçsin, böylece e-postada 6 haneli kod gider. Örnek: `Polyvo giriş kodun: {{ .Token }}`
- **Google:** Authentication › Providers › Google'ı aç; Google Cloud'dan OAuth istemci kimliği gerekir.
- **Apple:** Authentication › Providers › Apple'ı aç; Apple Developer hesabında "Sign in with Apple" anahtarı gerekir (App Store'a çıkmak için Apple girişi zorunludur, çünkü Google girişi var).
- Authentication › URL Configuration › **Redirect URLs** listesine `polyvo://auth` ekle.

## 3. Mia (Claude ile konuşma partneri)

Mia sunucuda çalışır; Anthropic anahtarı uygulamanın içine **asla** girmez.

1. [console.anthropic.com](https://console.anthropic.com) üzerinde hesap aç, **API Keys** bölümünden bir anahtar oluştur ve kredi yükle.
2. Bilgisayarına Supabase CLI kur ve projeye bağlan:
   ```bash
   npx supabase login
   npx supabase link --project-ref PROJE-KODUN
   ```
3. Anahtarı sunucu sırrı olarak kaydet ve fonksiyonu yükle:
   ```bash
   npx supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
   npx supabase functions deploy mia
   ```

Mia, `claude-opus-5-5` modelini düşük çaba (effort: low) ayarıyla kullanır, kısa ve hızlı cevap verir. Model bir isteği reddederse sunucu tarafı yedek model (fallback) devreye girer. Konuşmadaki hatalar otomatik olarak kullanıcının hata defterine yazılır.

**Maliyet tahmini:** Mia'nın bir cevabı yaklaşık 1–3 bin giriş, 200–400 çıkış token'ı tutar. Opus 5.5 fiyatıyla (1M token başına giriş 4$, çıkış 20$) bu, cevap başına yaklaşık 1 cent eder; 10 dakikalık bir konuşma 10–20 cent civarındadır. Free planda günlük 5 dakika sınırı bu yüzden önemli.

## 4. Sesli tanıma için geliştirme sürümü

Konuşmayı yazıya çeviren modül Expo Go'da yoktur. Expo Go'da uygulama açılır, Mia'ya yazarak cevap verilir. Sesle konuşmak için geliştirme sürümü kur:

```bash
npx expo run:ios       # Mac + Xcode gerekir
npx expo run:android   # Android Studio gerekir
# ya da bulutta: npx eas-cli@latest build --profile development
```

## 5. Çalıştır

```bash
npm install
npx expo start
```

## Sıradakiler

- Seviye testi ve A1–A2 ders içeriğinin veritabanına taşınması
- Grupların ve grup sohbetinin Supabase'e bağlanması (tablolar hazır)
- Sesli günlük kaydı (expo-audio) ve telaffuz puanı
- Hatırlatmalar (expo-notifications)
- Abonelikler: Free / Plus / Pro (RevenueCat) ve Free plan konuşma süresi sınırı
