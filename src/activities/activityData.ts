import { EmoteType, FishItem, GiftItem, MarshmallowStage } from '../types/game';

export const PRESET_MESSAGES_TH = [
  'คิดถึงนะ ♥',
  'ขอบคุณที่อยู่ด้วยกันนะ',
  'ปีหน้าเราก็อยู่ด้วยกันอีกนะ ♥',
  'หนาวจัง มานั่งผิงไฟกัน 🔥',
  'รักเธอนะ เจ้าก้อนความสุข 🤍',
  'พร้อมเคานต์ดาวน์ไปด้วยกันแล้ว! 🎆',
];

export const PRESET_MESSAGES_EN = [
  'Miss you so much ♥',
  'Thank you for being by my side',
  'Let’s stay together next year too ♥',
  'It’s chilly! Come sit by the fire 🔥',
  'Love you endlessly 🤍',
  'Ready to welcome 2027 with you! 🎆',
];

export const GIFT_CATALOG: GiftItem[] = [
  {
    id: 'pink-heart-box',
    emoji: '💝',
    boxColor: '#f472b6',
    ribbonColor: '#fef08a',
    nameTh: 'กล่องหัวใจสีชมพูพาสเทล',
    nameEn: 'Pastel Pink Heart Box',
    defaultNoteTh: 'มอบหัวใจดวงน้อยไว้ให้ดูแลข้ามปีนะ ♥',
    defaultNoteEn: 'Giving you my warm heart for 2027 ♥',
  },
  {
    id: 'hot-cocoa-set',
    emoji: '☕',
    boxColor: '#fb923c',
    ribbonColor: '#fef3c7',
    nameTh: 'ชุดโกโก้ร้อนมาร์ชเมลโลว์',
    nameEn: 'Cozy Marshmallow Hot Cocoa',
    defaultNoteTh: 'ดื่มโกโก้อุ่นๆ จะได้ไม่หนาวนะคนเก่ง',
    defaultNoteEn: 'A warm mug of cocoa to keep you cozy tonight!',
  },
  {
    id: 'starlight-snowglobe',
    emoji: '🔮',
    boxColor: '#818cf8',
    ribbonColor: '#fde047',
    nameTh: 'สโนว์โกลบแสงดาวฤดูหนาว',
    nameEn: 'Starlight Winter Snowglobe',
    defaultNoteTh: 'เก็บความทรงจำคืนข้ามปีของเราไว้ในนี้นะ ❄️',
    defaultNoteEn: 'Keeping tonight’s snowy memory safe forever ❄️',
  },
  {
    id: 'knitted-scarf',
    emoji: '🧣',
    boxColor: '#f87171',
    ribbonColor: '#ffffff',
    nameTh: 'ผ้าพันคอไหมพรมถักมือ',
    nameEn: 'Hand-Knitted Cozy Scarf',
    defaultNoteTh: 'พันคอให้อุ่นๆ แทนอ้อมกอดของเรานะ 🤗',
    defaultNoteEn: 'Wrap up warm like a hug from me 🤗',
  },
  {
    id: 'music-box-2027',
    emoji: '🎶',
    boxColor: '#38bdf8',
    ribbonColor: '#fbcfe8',
    nameTh: 'กล่องดนตรีคืนข้ามปี 2027',
    nameEn: 'New Year 2027 Music Box',
    defaultNoteTh: 'ขอให้ทุกวันในปี 2027 มีแต่เสียงเพลงแห่งความสุขนะ',
    defaultNoteEn: 'May every day of 2027 play a gentle happy tune!',
  },
  {
    id: 'shooting-star-wish',
    emoji: '🌟',
    boxColor: '#a855f7',
    ribbonColor: '#fde047',
    nameTh: 'กล่องคำอธิษฐานดาวตก',
    nameEn: 'Shooting Star Wish Box',
    defaultNoteTh: 'อธิษฐานขอให้เราได้ฉลองปีใหม่ด้วยกันทุกๆ ปีเลย ♥',
    defaultNoteEn: 'Wishing to celebrate every New Year together ♥',
  },
];

export const FISH_CATALOG: FishItem[] = [
  {
    id: 'snow-koi',
    emoji: '🐟',
    rarity: 'common',
    nameTh: 'ปลาคาร์ปเกล็ดหิมะ',
    nameEn: 'Snowflake Koi',
    descTh: 'เกล็ดสีขาวระยิบระยับเหมือนปุยหิมะแรกของปี',
    descEn: 'Scales shimmering softly like fresh winter snow.',
    color: '#93c5fd',
  },
  {
    id: 'aurora-salmon',
    emoji: '🐠',
    rarity: 'common',
    nameTh: 'ปลาแซลมอนแสงเหนือ',
    nameEn: 'Aurora Salmon',
    descTh: 'ครีบสีชมพูอมม่วงสะท้อนแสงดาวบนท้องฟ้า',
    descEn: 'Pastel pink and purple fins reflecting the night sky.',
    color: '#f472b6',
  },
  {
    id: 'puffer-plush',
    emoji: '🐡',
    rarity: 'rare',
    nameTh: 'ปลาปักเป้าแก้มป่อง',
    nameEn: 'Chubby Ice Puffer',
    descTh: 'ตัวกลมปุ๊กน่ารักเหมือนตุ๊กตานุ่มนิ่ม',
    descEn: 'Round and squishy just like a little winter plushie!',
    color: '#fbbf24',
  },
  {
    id: 'love-bottle',
    emoji: '💌',
    rarity: 'rare',
    nameTh: 'ขวดแก้วจดหมายรักข้ามปี',
    nameEn: 'New Year Love-Note Bottle',
    descTh: 'ข้างในมีข้อความเขียนว่า "โชคดีที่มีเธอในปี 2027 ♥"',
    descEn: 'Inside is a tiny scroll: "So lucky to have you in 2027 ♥"',
    color: '#fb7185',
  },
  {
    id: 'golden-2027-carp',
    emoji: '🌟',
    rarity: 'legendary',
    nameTh: 'ปลามงคลทองคำ 2027',
    nameEn: 'Golden Blessing Carp 2027',
    descTh: 'ปลาหายากในตำนาน! นำความรักและความโชคดีมาให้ทั้งคู่ตลอดปี',
    descEn: 'Legendary catch! Brings warmth, love, and luck all through 2027!',
    color: '#fde047',
  },
  {
    id: 'crystal-jelly',
    emoji: '🪼',
    rarity: 'rare',
    nameTh: 'แมงกะพรุนคริสตัลเรืองแสง',
    nameEn: 'Glowing Crystal Jelly',
    descTh: 'ส่องแสงสีฟ้าอ่อนๆ ใต้น้ำแข็งเหมือนโคมไฟดวงจิ๋ว',
    descEn: 'Glows gently beneath the ice like a floating lantern.',
    color: '#67e8f9',
  },
];

export function rollRandomFish(): FishItem {
  const roll = Math.random();
  let pool: FishItem[];
  if (roll > 0.86) {
    pool = FISH_CATALOG.filter((f) => f.rarity === 'legendary');
  } else if (roll > 0.48) {
    pool = FISH_CATALOG.filter((f) => f.rarity === 'rare');
  } else {
    pool = FISH_CATALOG.filter((f) => f.rarity === 'common');
  }
  if (pool.length === 0) pool = FISH_CATALOG;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function getMarshmallowStageFromProgress(progress: number): MarshmallowStage {
  if (progress <= 0) return 'raw';
  if (progress < 32) return 'raw';
  if (progress < 58) return 'warming';
  if (progress < 82) return 'golden';
  if (progress < 96) return 'toasty';
  return 'burnt';
}

export function getMarshmallowHexColor(stage: MarshmallowStage): string {
  switch (stage) {
    case 'none':
    case 'raw':
      return '#fffaf5';
    case 'warming':
      return '#fde68a';
    case 'golden':
      return '#eab308';
    case 'toasty':
      return '#b45309';
    case 'burnt':
      return '#292524';
  }
}

export interface EmoteDefinition {
  emote: EmoteType;
  icon: string;
  bubbleTh: string;
  bubbleEn: string;
  durationMs: number;
}

export const EMOTE_DEFINITIONS: Record<string, EmoteDefinition> = {
  wave: {
    emote: 'wave',
    icon: '👋',
    bubbleTh: 'ทางนี้ๆ โบกมือทักทาย~ 👋',
    bubbleEn: 'Hey there~ waving at you! 👋',
    durationMs: 3600,
  },
  dance: {
    emote: 'dance',
    icon: '💃',
    bubbleTh: 'ดุ๊กดิ๊กๆ เต้นฉลองกัน! 🎶',
    bubbleEn: 'Wiggle dance party! 🎶',
    durationMs: 5500,
  },
  hug_waiting: {
    emote: 'hug_waiting',
    icon: '🤗',
    bubbleTh: 'ขอกอดหน่อยน้า~ 🤗♥',
    bubbleEn: 'Come give me a hug~ 🤗♥',
    durationMs: 10000,
  },
  sit: {
    emote: 'sit',
    icon: '❄️',
    bubbleTh: 'นั่งชมหิมะด้วยกันนะ ❄️',
    bubbleEn: 'Sitting softly in the snow ❄️',
    durationMs: 60000,
  },
  sleep: {
    emote: 'sleep',
    icon: '💤',
    bubbleTh: 'ง่วงจัง ขอนอนพิงหน่อยนะ... Zzz 💤',
    bubbleEn: 'Getting sleepy... Zzz 💤',
    durationMs: 60000,
  },
  jump: {
    emote: 'jump',
    icon: '⭐',
    bubbleTh: 'ดึ๋งดั๋ง! ดีใจจังเลย ⭐',
    bubbleEn: 'Boing! So happy! ⭐',
    durationMs: 2400,
  },
  kiss: {
    emote: 'kiss',
    icon: '😘',
    bubbleTh: 'ส่งจุ๊บไปให้นะ จุ๊บๆ 😘♥',
    bubbleEn: 'Blowing you a sweet kiss 😘♥',
    durationMs: 3500,
  },
  hold_hands: {
    emote: 'hold_hands',
    icon: '🤝',
    bubbleTh: 'จับมือกันไว้แน่นๆ เลยนะ 🤝♥',
    bubbleEn: 'Holding hands together 🤝♥',
    durationMs: 12000,
  },
};

// Fixed landmark coordinates in the 3D winter world
// Note: rotY = 0 faces +Z (directly outward toward the camera/screen!)
export const WORLD_LANDMARKS = {
  campfireCenter: { x: -4.2, z: 3.5 },
  campfireSeats: [
    { x: -4.95, z: 2.58, rotY: 0.24 },
    { x: -3.45, z: 2.58, rotY: -0.24 },
  ],
  fishingHoleCenter: { x: 4.8, z: 3.6 },
  fishingSeats: [
    { x: 4.2, z: 2.38, rotY: 0.18 },
    { x: 5.4, z: 2.38, rotY: -0.18 },
  ],
  centerStage: [
    { x: -1.1, z: 2.4, rotY: 0.1 },
    { x: 1.1, z: 2.4, rotY: -0.1 },
  ],
};
