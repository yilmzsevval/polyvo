// Placeholder data until the backend (Supabase) is connected.
export type LevelCode = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export const user = {
  name: 'Emre',
  level: 'A2' as LevelCode,
  streakDays: 12,
  xp: 1240,
  words: 186,
  plan: 'free' as 'free' | 'plus' | 'pro',
  dailyGoalMin: 10,
  todayMin: 6,
};

export const levels: { code: LevelCode; name: string; status: 'done' | 'current' | 'locked'; progress?: string }[] = [
  { code: 'A1', name: 'Başlangıç', status: 'done', progress: '5/5' },
  { code: 'A2', name: 'Temel', status: 'current', progress: '3/5' },
  { code: 'B1', name: 'Orta', status: 'locked' },
  { code: 'B2', name: 'Orta üstü', status: 'locked' },
  { code: 'C1', name: 'İleri', status: 'locked' },
];

export const currentUnit = { level: 'A2', title: 'Birim 3: Alışveriş', lesson: 4, lessons: 5 };

export type ChatLine = { who: 'ai' | 'me'; text: string; tr?: string; tip?: string };

// Scripted demo of the "order at a café" speaking task. Replaced by the AI partner later.
export const cafeScript: ChatLine[] = [
  { who: 'ai', text: 'Hi! Welcome to Sunny Café. What can I get for you?', tr: 'Merhaba! Sunny Café’ye hoş geldin. Sana ne getirebilirim?' },
  { who: 'me', text: 'I want a coffee and... one cake, please.', tip: 'Daha doğal: "I’d like a coffee and a piece of cake, please."' },
  { who: 'ai', text: 'Sure! Would you like it to stay or to go?', tr: 'Tabii! Burada mı, yoksa paket mi olsun?' },
  { who: 'me', text: 'To stay, please. How much is it?', tip: 'Harika! Doğru yapı, akıcı telaffuz.' },
  { who: 'ai', text: 'That’s six dollars. Enjoy your coffee!', tr: 'Altı dolar. Kahvenin tadını çıkar!' },
];

export type Group = { id: string; level: LevelCode; name: string; members: number; countries: number; next: string };

export const groups: Group[] = [
  { id: 'g1', level: 'A1', name: 'Absolute Beginners', members: 510, countries: 42, next: 'Sonraki sesli oda: bugün 19:00' },
  { id: 'g2', level: 'A2', name: 'Daily Chat', members: 128, countries: 18, next: 'Sonraki sesli oda: bugün 21:00' },
  { id: 'g3', level: 'A2', name: 'Travel Talk', members: 342, countries: 27, next: 'Haftalık hedef: 5 konuşma görevi' },
  { id: 'g4', level: 'A2', name: 'Work English Starters', members: 96, countries: 11, next: 'Sonraki sesli oda: yarın 20:30' },
];

export const levelOrder: LevelCode[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
export const isLevelUnlocked = (lvl: LevelCode, userLevel: LevelCode) =>
  levelOrder.indexOf(lvl) <= levelOrder.indexOf(userLevel);

// --- Differentiators -------------------------------------------------------

export type Scenario = { id: string; title: string; level: LevelCode; minutes: number; icon: { ios: string; android: string; web: string } };

export const scenarios: Scenario[] = [
  { id: 'cafe', title: 'Kafede sipariş', level: 'A2', minutes: 3, icon: { ios: 'cup.and.saucer.fill', android: 'local_cafe', web: 'local_cafe' } },
  { id: 'airport', title: 'Havalimanında check-in', level: 'A2', minutes: 4, icon: { ios: 'airplane', android: 'flight', web: 'flight' } },
  { id: 'doctor', title: 'Doktor randevusu', level: 'A2', minutes: 4, icon: { ios: 'cross.case.fill', android: 'medical_services', web: 'medical_services' } },
  { id: 'interview', title: 'İş görüşmesi', level: 'B1', minutes: 6, icon: { ios: 'briefcase.fill', android: 'work', web: 'work' } },
];

export type Mistake = { id: string; said: string; better: string; why: string; from: string; count: number };

// Collected automatically from the user's own conversations.
export const mistakes: Mistake[] = [
  { id: 'm1', said: 'I want a coffee and one cake.', better: 'I’d like a coffee and a piece of cake.', why: 'Sipariş verirken "I’d like" daha kibar; kek için "a piece of".', from: 'Kafede sipariş', count: 3 },
  { id: 'm2', said: 'I am agree with you.', better: 'I agree with you.', why: '"agree" bir fiil, önüne "am" gelmez.', from: 'Daily Chat grubu', count: 2 },
  { id: 'm3', said: 'He go to work by bus.', better: 'He goes to work by bus.', why: 'He/She/It ile geniş zamanda fiile -s eklenir.', from: 'Sesli günlük', count: 4 },
  { id: 'm4', said: 'I have 25 years old.', better: 'I am 25 years old.', why: 'Yaş söylerken "have" değil "be" kullanılır.', from: 'Tandem: Sarah', count: 1 },
];

export type JournalEntry = { day: number; date: string; seconds: number; pron: number; fluency: number; words: number };

export const journal: JournalEntry[] = [
  { day: 1, date: '29 Kasım', seconds: 34, pron: 61, fluency: 48, words: 41 },
  { day: 7, date: '5 Aralık', seconds: 52, pron: 72, fluency: 63, words: 78 },
  { day: 12, date: 'Dün', seconds: 60, pron: 79, fluency: 71, words: 96 },
];

export const journalPrompt = 'Bugün seni en çok ne güldürdü? Bir dakika anlat.';

export type TandemPartner = { name: string; country: string; native: string; learning: string; level: LevelCode; match: number };

export const tandemPartner: TandemPartner = { name: 'Sarah', country: 'Kanada', native: 'İngilizce', learning: 'Türkçe', level: 'A2', match: 92 };

export type HuntWord = { en: string; tr: string; ipa: string; example: string };

// Objects "detected" in the user's photo. Real version: expo-camera + vision model.
export const huntResult: HuntWord[] = [
  { en: 'mug', tr: 'kupa', ipa: '/mʌɡ/', example: 'I drink tea from my favourite mug.' },
  { en: 'houseplant', tr: 'saksı bitkisi', ipa: '/ˈhaʊsplɑːnt/', example: 'My houseplant needs more sunlight.' },
  { en: 'charger', tr: 'şarj aleti', ipa: '/ˈtʃɑːdʒər/', example: 'Can I borrow your phone charger?' },
];

export type Accent = 'us' | 'uk' | 'au';
export const accents: { id: Accent; label: string }[] = [
  { id: 'us', label: 'Amerikan' },
  { id: 'uk', label: 'İngiliz' },
  { id: 'au', label: 'Avustralya' },
];

export const shadowLines = [
  'Could you tell me the way to the station?',
  'I’m not sure, but I think it’s around the corner.',
  'That sounds great. Let’s meet at seven.',
];

export const weeklyQuest = {
  title: 'Gerçek bir İngilizce cümle kur',
  body: 'Bu hafta gerçek hayatta İngilizce bir şey yap: bir turiste yol tarif et, İngilizce bir yoruma cevap yaz ya da yabancı bir müşteriyle konuş.',
  xp: 100,
  daysLeft: 4,
};
