# Polyvo

Konuşarak dil öğrenme uygulaması. İlk dil İngilizce; seviyeler CEFR (A1–C2), yapay zekâ ile sesli konuşma pratiği, seviyeye göre gruplar, hatırlatmalar. iOS ve Android için React Native + Expo ile yazılır.

## Polyvo'yu farklı kılanlar

- **Kendi senaryonu yaz** (`app/(tabs)/speak.tsx`, `app/conversation.tsx`): gerçek hayattaki bir durumu yaz, Mia canlandırsın.
- **Hata defteri** (`app/mistakes.tsx`): kendi konuşmalarındaki hatalardan kişisel tekrar kartları.
- **Sesli günlük** (`app/journal.tsx`): günde 1 dakika konuş, ilk kaydınla bugünkünü karşılaştır.
- **Kelime avı** (`app/word-hunt.tsx`): etrafının fotoğrafını çek, nesnelerin İngilizcesini öğren.
- **Gölge konuşma** (`app/shadowing.tsx`): Mia'yı seçtiğin aksanla (ABD, İngiltere, Avustralya) taklit et.
- **Kaygısız mod** (`app/conversation.tsx`): konuşurken düzeltme yok, sadece cesaretlendirme.
- **Haftalık gerçek dünya görevi** (`app/(tabs)/learn.tsx`): uygulama dışında gerçek bir İngilizce deneyim.
- **Tandem partner** (`app/(tabs)/groups.tsx`): ana dili İngilizce olup Türkçe öğrenen biriyle karşılıklı pratik.

## Çalıştırma

```bash
npm install
npx expo start
```

Telefonda **Expo Go** uygulamasıyla QR kodu okut, ya da `i` (iOS simülatör) / `a` (Android emülatör) tuşuna bas.

## Yapı

| Klasör | İçerik |
| --- | --- |
| `app/index.tsx` | Karşılama ve giriş ekranı |
| `app/(tabs)/` | Öğren, Konuş, Gruplar, Profil sekmeleri |
| `components/` | Ortak arayüz parçaları (Card, Button, Toggle, GoalRing, Screen) |
| `theme/` | Renkler, yazı tipleri, köşe yarıçapları (mavi tema) |
| `data/mock.ts` | Arka uç bağlanana kadar örnek veriler |

## Durum

Hesaplar (Supabase Auth), veritabanı şeması ve Mia (Claude, Supabase Edge Function) hazır. `.env` girilmezse uygulama demo modunda örnek verilerle çalışır. Kurulum: [docs/SETUP.md](docs/SETUP.md).

Sıradaki adımlar:
1. Supabase: hesaplar (Apple, Google, e-posta), profil, ilerleme
2. Seviye testi ve A1–A2 ders içeriği
3. Sesli konuşma: konuşmayı yazıya çevirme, Claude ile konuşma partneri, metni sese çevirme, telaffuz puanı
4. Gruplar ve grup sohbeti (Supabase Realtime)
5. Hatırlatmalar (expo-notifications)
6. Abonelikler: Free / Plus / Pro (RevenueCat)
