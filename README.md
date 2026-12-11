# Polyvo

Konuşarak dil öğrenme uygulaması. İlk dil İngilizce; seviyeler CEFR (A1–C2), yapay zekâ ile sesli konuşma pratiği, seviyeye göre gruplar, hatırlatmalar. iOS ve Android için React Native + Expo ile yazılır.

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

Bu sürüm onaylanan prototipin koda dökülmüş hâlidir; veriler örnektir.

Sıradaki adımlar:
1. Supabase: hesaplar (Apple, Google, e-posta), profil, ilerleme
2. Seviye testi ve A1–A2 ders içeriği
3. Sesli konuşma: konuşmayı yazıya çevirme, Claude ile konuşma partneri, metni sese çevirme, telaffuz puanı
4. Gruplar ve grup sohbeti (Supabase Realtime)
5. Hatırlatmalar (expo-notifications)
6. Abonelikler: Free / Plus / Pro (RevenueCat)
