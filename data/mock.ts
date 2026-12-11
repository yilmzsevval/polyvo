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
