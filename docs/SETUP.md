# Polyvo kurulum rehberi (gerçek altyapı)

Uygulama ayarsız da açılır: `.env` yoksa **demo modunda** örnek verilerle çalışır. Gerçek hesaplar, veritabanı ve Mia'nın gerçekten konuşması için aşağıdaki adımlar gerekir. Toplam 20–30 dakika.

## 1. Supabase projesi (hesaplar + veritabanı)

1. [supabase.com](https://supabase.com) üzerinde ücretsiz hesap aç, **New project** de. Bölge olarak Avrupa (ör. Frankfurt) seç.
2. Sol menüden **SQL Editor** aç, `supabase/migrations/0001_init.sql` dosyasının tamamını yapıştır, **Run** de. Tablolar, güvenlik kuralları ve ses dosyaları için depolama alanı kurulur.
3. **Project Settings › API** sayfasından iki değeri kopyala ve proje klasöründe `.env` dosyası oluştur (`.env.example` örneğine bak):
   ```
   EXPO_PUBLIC_SUPABASE_URL=...
   EXPO_PUBLIC_SUPABASE_ANON_KEY=...
   ```
   Bu iki değer herkese açık olabilir; veriyi satır bazlı güvenlik kuralları korur.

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

Mia, kullanıcının planına göre model seçer: Free ve Plus'ta `claude-haiku-5-5`, Pro'da `claude-sonnet-5-5`. İkisi de düşük çaba (effort: low) ayarıyla kısa ve hızlı cevap verir. Pro'da model bir isteği reddederse sunucu tarafı yedek model (fallback) devreye girer; Haiku'da bu özellik yok, reddedilen istekte Mia nazikçe tekrar denemeyi önerir. Konuşmadaki hatalar otomatik olarak kullanıcının hata defterine yazılır.

**Maliyet tahmini:** Mia'nın bir cevabı yaklaşık 1–3 bin giriş, 200–400 çıkış token'ı tutar. 1M token başına fiyatlar: Haiku 5.5 giriş 0,10 $ / çıkış 0,50 $, Sonnet 5.5 giriş 2 $ / çıkış 10 $. Bu, Haiku'da cevap başına yaklaşık 0,03 cent, Sonnet'te yaklaşık 0,5 cent eder. Fiyatlandırma hesabı ses işleme payıyla birlikte dakika başına Haiku'da 0,005 $, Sonnet'te 0,01 $ varsayar.

**Planlar (onaylandı, 11 Aralık 2026):** Free günde 5 dk Mia; Plus 5,99 $/ay veya 34,99 $/yıl (TR 129,99 TL/ay, 799,99 TL/yıl), günde 10 dk; Pro 11,99 $/ay veya 79,99 $/yıl (TR 299,99 TL/ay, 1.999,99 TL/yıl), günde 20 dk. Günlük sınır `0003_mia_daily_limit.sql` ile uygulanır: konuşma cihazda seslendirildiği için her Mia cevabı 30 saniye sayılır (Free 10, Plus 20, Pro 40 cevap/gün, UTC günü). Bu migration'ı da SQL editöründe çalıştır.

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
