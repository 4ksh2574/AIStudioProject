export type ThemeId =
  | 'cotton-candy'
  | 'lavender-mint'
  | 'rose-gold'
  | 'emerald'
  | 'sapphire'
  | 'amber';
export type WorldId = 'cloudland' | 'observatory' | 'rooftop' | 'sanctuary';
export type SoundId = 'music-box' | 'piano' | 'synthwave' | 'orchestral';
export type IntensityId = 'gentle' | 'festive' | 'overdrive';
export type GiftId = 'mochi-bunny' | 'pudding-bear' | 'berry-kitty' | 'cloud-puppy';

export type StageId =
  | 'STAGE_0_CREATOR'
  | 'STAGE_1_BALLOONS'
  | 'MINIGAME_PINATA'
  | 'STAGE_2_CAKE'
  | 'STAGE_3_PULLCORD'
  | 'MINIGAME_LANTERNS'
  | 'STAGE_4_GIFT'
  | 'STAGE_4B_PLUSH'
  | 'STAGE_5_CARD';

export interface WishPayload {
  name: string;
  age: number;
  theme: ThemeId;
  msg: string;
  from: string;
  world: WorldId;
  sound: SoundId;
  intensity: IntensityId;
  gift: GiftId;
  secret: string;
  games: boolean;
  photos?: string[];
}

export interface ThemeSpec {
  id: ThemeId;
  label: string;
  accent: string;
  accentDeep: string;
  accentHighlight: string;
  accentGlow: string;
  hexPrimary: number;
  hexHighlight: number;
  hexDeep: number;
  balloons: [string, string, string][];
}

export interface WorldSpec {
  id: WorldId;
  label: string;
  subtitle: string;
  fogHex: number;
  skyTop: string;
  skyBottom: string;
  isLight: boolean;
}

export interface SoundSpec {
  id: SoundId;
  label: string;
  subtitle: string;
  bpm: number;
}

export interface IntensitySpec {
  id: IntensityId;
  label: string;
  subtitle: string;
  particleMultiplier: number;
  cannonCount: number;
}

export interface GiftSpec {
  id: GiftId;
  label: string;
  shortLabel: string;
  subtitle: string;
  treatName: string;
  accentHex: string;
  cheers: [string, string, string];
}

export const GIFTS: Record<GiftId, GiftSpec> = {
  'mochi-bunny': {
    id: 'mochi-bunny',
    label: 'Mochi Plush Bunny',
    shortLabel: 'Mochi Bunny',
    subtitle: 'Floppy ears & strawberry polka bow',
    treatName: 'Strawberry Cake',
    accentHex: '#FF8FB8',
    cheers: ['Boop! That tickles!', 'Yay, yummy strawberry!', 'Best birthday hug ever!'],
  },
  'pudding-bear': {
    id: 'pudding-bear',
    label: 'Pudding Plush Bear',
    shortLabel: 'Pudding Bear',
    subtitle: 'Honey caramel fur & mint bowtie',
    treatName: 'Honey Pancake',
    accentHex: '#F3B469',
    cheers: ['Hehe, so squishy!', 'Mmm, honey pancakes!', 'Bear hug for the star!'],
  },
  'berry-kitty': {
    id: 'berry-kitty',
    label: 'Berry Calico Kitty',
    shortLabel: 'Berry Kitty',
    subtitle: 'Blush whiskers & golden star bell',
    treatName: 'Matcha Boba',
    accentHex: '#F48FB1',
    cheers: ['Purr-fect birthday squeeze!', 'Sweet boba time!', 'Jingle-spin hooray!'],
  },
  'cloud-puppy': {
    id: 'cloud-puppy',
    label: 'Sleepy Cloud Puppy',
    shortLabel: 'Cloud Puppy',
    subtitle: 'Fluffy cream curls & moon collar',
    treatName: 'Star Macaron',
    accentHex: '#A78BFA',
    cheers: ['Arf! Belly rubs please!', 'Crunchy star macaron!', 'Tail-wagging party twirl!'],
  },
};

export const DEFAULT_SECRET_GIFT =
  'Redeemable for one sweet celebration treat & ice cream date — my treat!';

export const THEMES: Record<ThemeId, ThemeSpec> = {
  'cotton-candy': {
    id: 'cotton-candy',
    label: 'Cotton Candy',
    accent: '#F48FB1',
    accentDeep: '#C25982',
    accentHighlight: '#FFE4EE',
    accentGlow: 'rgba(244, 143, 177, 0.34)',
    hexPrimary: 0xf48fb1,
    hexHighlight: 0xffe4ee,
    hexDeep: 0xc25982,
    balloons: [
      ['#FFF0F5', '#FFA8C5', '#D6658D'],
      ['#FFF9DB', '#FFE082', '#D4A138'],
      ['#E8FFF6', '#8CE5C4', '#42A885'],
      ['#F3EBFF', '#C5A3FF', '#815EC2'],
    ],
  },
  'lavender-mint': {
    id: 'lavender-mint',
    label: 'Lavender Mint',
    accent: '#A78BFA',
    accentDeep: '#6D4AC9',
    accentHighlight: '#EDE9FE',
    accentGlow: 'rgba(167, 139, 250, 0.32)',
    hexPrimary: 0xa78bfa,
    hexHighlight: 0xede9fe,
    hexDeep: 0x6d4ac9,
    balloons: [
      ['#F5F0FF', '#C4B5FD', '#7E65C9'],
      ['#E6FFF5', '#7CE8C1', '#389E7C'],
      ['#FFF1EB', '#FFB399', '#D67052'],
      ['#FFF9DB', '#FFE082', '#D4A138'],
    ],
  },
  'rose-gold': {
    id: 'rose-gold',
    label: 'Rose Gold',
    accent: '#E8A898',
    accentDeep: '#9F5B4D',
    accentHighlight: '#FAE2DB',
    accentGlow: 'rgba(232, 168, 152, 0.28)',
    hexPrimary: 0xe8a898,
    hexHighlight: 0xfae2db,
    hexDeep: 0x9f5b4d,
    balloons: [
      ['#FAD7CE', '#E39786', '#8D493D'],
      ['#F6E2B3', '#D4AF6A', '#7A5B22'],
      ['#E8D5E6', '#BC8EB8', '#6B4268'],
      ['#FFE7DF', '#DC8C7B', '#7C3E32'],
    ],
  },
  emerald: {
    id: 'emerald',
    label: 'Emerald Luxury',
    accent: '#34D399',
    accentDeep: '#0D7A57',
    accentHighlight: '#C6F7E2',
    accentGlow: 'rgba(52, 211, 153, 0.26)',
    hexPrimary: 0x34d399,
    hexHighlight: 0xc6f7e2,
    hexDeep: 0x0d7a57,
    balloons: [
      ['#B6F5DB', '#2BB885', '#0B5D41'],
      ['#F6E2B3', '#D4AF6A', '#7A5B22'],
      ['#C8EFEA', '#4BB8A9', '#165F56'],
      ['#E0FBE8', '#52D18E', '#136B3F'],
    ],
  },
  sapphire: {
    id: 'sapphire',
    label: 'Royal Sapphire',
    accent: '#60A5FA',
    accentDeep: '#1E4FA3',
    accentHighlight: '#DBEAFE',
    accentGlow: 'rgba(96, 165, 250, 0.28)',
    hexPrimary: 0x60a5fa,
    hexHighlight: 0xdbeafe,
    hexDeep: 0x1e4fa3,
    balloons: [
      ['#CFE4FF', '#4D94EE', '#1A448E'],
      ['#F6E2B3', '#D4AF6A', '#7A5B22'],
      ['#D9DBFF', '#7B84F0', '#2E3588'],
      ['#CBEFFF', '#38BDF8', '#145C85'],
    ],
  },
  amber: {
    id: 'amber',
    label: 'Warm Amber',
    accent: '#F59E0B',
    accentDeep: '#A15C07',
    accentHighlight: '#FEF0C7',
    accentGlow: 'rgba(245, 158, 11, 0.28)',
    hexPrimary: 0xf59e0b,
    hexHighlight: 0xfef0c7,
    hexDeep: 0xa15c07,
    balloons: [
      ['#FDE6A8', '#F2A322', '#8D5206'],
      ['#FAD7CE', '#E88B6B', '#883F2A'],
      ['#FFF1C2', '#D4AF6A', '#785A20'],
      ['#FFE0B2', '#FB8C00', '#8A4400'],
    ],
  },
};

export const WORLDS: Record<WorldId, WorldSpec> = {
  cloudland: {
    id: 'cloudland',
    label: 'Pastel Cloudland',
    subtitle: 'Fluffy clouds, rainbow arch & cheering bunny friends',
    fogHex: 0xf7ebf6,
    skyTop: '#fdeef7',
    skyBottom: '#ebe5ff',
    isLight: true,
  },
  observatory: {
    id: 'observatory',
    label: 'Celestial Observatory',
    subtitle: 'Orbiting brass astrolabe rings & starlight lanterns',
    fogHex: 0x090d18,
    skyTop: '#070a14',
    skyBottom: '#131a2f',
    isLight: false,
  },
  rooftop: {
    id: 'rooftop',
    label: 'Skyline Rooftop',
    subtitle: 'Floating terrace pavilion & warm bistro light arches',
    fogHex: 0x0c0e17,
    skyTop: '#080b13',
    skyBottom: '#181e30',
    isLight: false,
  },
  sanctuary: {
    id: 'sanctuary',
    label: 'Botanical Sanctuary',
    subtitle: 'Faceted crystal spires & luminous night blossoms',
    fogHex: 0x081014,
    skyTop: '#060c11',
    skyBottom: '#102128',
    isLight: false,
  },
};

export const SOUNDS: Record<SoundId, SoundSpec> = {
  'music-box': {
    id: 'music-box',
    label: 'Music Box & Chimes',
    subtitle: 'Twinkling celesta bells & cheerful cozy chimes',
    bpm: 92,
  },
  piano: {
    id: 'piano',
    label: 'Felt Piano Nocturne',
    subtitle: 'Intimate soft-hammer piano chords',
    bpm: 74,
  },
  synthwave: {
    id: 'synthwave',
    label: 'Synthwave Euphoria',
    subtitle: 'Warm analog bassline & pulsing neon pads',
    bpm: 104,
  },
  orchestral: {
    id: 'orchestral',
    label: 'Chamber Strings & Chimes',
    subtitle: 'Lush orchestral swells & glockenspiel bells',
    bpm: 86,
  },
};

export const INTENSITIES: Record<IntensityId, IntensitySpec> = {
  gentle: {
    id: 'gentle',
    label: 'Gentle',
    subtitle: 'Poetic shimmer & calm physics',
    particleMultiplier: 0.75,
    cannonCount: 45,
  },
  festive: {
    id: 'festive',
    label: 'Festive',
    subtitle: 'Rich bursts & lively party dynamics',
    particleMultiplier: 1.0,
    cannonCount: 80,
  },
  overdrive: {
    id: 'overdrive',
    label: 'Overdrive',
    subtitle: 'Maximum hearts, stars & celebration magic',
    particleMultiplier: 1.55,
    cannonCount: 130,
  },
};

export function getTheme(themeId: string): ThemeSpec {
  return THEMES[themeId as ThemeId] || THEMES['cotton-candy'];
}

export function getWorld(worldId: string): WorldSpec {
  return WORLDS[worldId as WorldId] || WORLDS.cloudland;
}

export function getSoundSpec(soundId: string): SoundSpec {
  return SOUNDS[soundId as SoundId] || SOUNDS['music-box'];
}

export function getIntensitySpec(intensityId: string): IntensitySpec {
  return INTENSITIES[intensityId as IntensityId] || INTENSITIES.festive;
}

export function getGift(giftId: string): GiftSpec {
  return GIFTS[giftId as GiftId] || GIFTS['mochi-bunny'];
}

export interface ThemeCssVars {
  '--accent': string;
  '--accent-deep': string;
  '--accent-highlight': string;
  '--accent-glow': string;
  '--accent-soft': string;
  '--accent-surface': string;
  '--accent-trim': string;
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const n = Number.parseInt(full, 16);
  if (!Number.isFinite(n)) return [244, 143, 177];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixHex(hexA: string, hexB: string, weightB: number): string {
  const w = Math.max(0, Math.min(1, weightB));
  const [r1, g1, b1] = parseHexRgb(hexA);
  const [r2, g2, b2] = parseHexRgb(hexB);
  const r = Math.round(r1 + (r2 - r1) * w);
  const g = Math.round(g1 + (g2 - g1) * w);
  const b = Math.round(b1 + (b2 - b1) * w);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export function getThemeCssVariables(themeId: string): ThemeCssVars {
  const spec = getTheme(themeId);
  return {
    '--accent': spec.accent,
    '--accent-deep': spec.accentDeep,
    '--accent-highlight': spec.accentHighlight,
    '--accent-glow': spec.accentGlow,
    '--accent-soft': mixHex('#fffdf9', spec.accent, 0.12),
    '--accent-surface': mixHex('#fffdf9', spec.accent, 0.24),
    '--accent-trim': mixHex('#ffffff', spec.accent, 0.56),
  };
}

export function applyThemeCssVariables(
  themeId: string,
  target?: { style: { setProperty: (name: string, value: string) => void } } | null
): ThemeCssVars {
  const vars = getThemeCssVariables(themeId);
  const root =
    target ?? (typeof document !== 'undefined' ? document.documentElement : null);
  if (root) {
    (Object.keys(vars) as (keyof ThemeCssVars)[]).forEach((key) => {
      root.style.setProperty(key, vars[key]);
    });
  }
  return vars;
}

export function clampAge(rawAge: unknown): number | null {
  const n = Number(rawAge);
  if (!Number.isFinite(n)) return null;
  const rounded = Math.round(n);
  if (rounded < 1) return null;
  return Math.min(99, rounded);
}

export function getBalloonRenderCount(age: number): number {
  const validAge = clampAge(age) ?? 1;
  return Math.min(60, validAge);
}

export function getOrdinal(n: number): string {
  const num = Math.abs(Math.round(Number(n) || 0));
  const mod100 = num % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${num}th`;
  switch (num % 10) {
    case 1:
      return `${num}st`;
    case 2:
      return `${num}nd`;
    case 3:
      return `${num}rd`;
    default:
      return `${num}th`;
  }
}

export function utf8ToBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function base64UrlToUtf8(b64Url: string): string {
  let b64 = String(b64Url || '').replace(/-/g, '+').replace(/_/g, '/');
  const pad = b64.length % 4;
  if (pad) {
    b64 += '='.repeat(4 - pad);
  }
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export const MAX_RECIPIENT_PHOTOS = 6;
export const MAX_PHOTO_DATA_URL_LENGTH = 360000;
const SAFE_IMAGE_DATA_URI_RE = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;
const SAFE_HTTP_URL_RE = /^https?:\/\/[^\s"'<>]+$/i;

export function normalizePhotoSrc(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (trimmed.length < 10 || trimmed.length > MAX_PHOTO_DATA_URL_LENGTH) return null;
  const dataUriMatch = trimmed.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=]+)$/i);
  if (dataUriMatch) {
    return `data:image/${dataUriMatch[1].toLowerCase()};base64,${dataUriMatch[2]}`;
  }
  if (SAFE_HTTP_URL_RE.test(trimmed)) return trimmed;
  return null;
}

export function normalizePhotos(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const valid: string[] = [];
  for (const item of raw) {
    const clean = normalizePhotoSrc(item);
    if (clean) {
      valid.push(clean);
      if (valid.length >= MAX_RECIPIENT_PHOTOS) break;
    }
  }
  return valid;
}

export function getNextPhotoIndex(currentIndex: number, totalPhotos: number): number {
  const total = Math.max(0, Math.floor(Number(totalPhotos) || 0));
  if (total <= 1) return 0;
  const current = ((Math.floor(Number(currentIndex) || 0) % total) + total) % total;
  return (current + 1) % total;
}

export function normalizeWishPayload(raw: Record<string, unknown>): WishPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const name = String(raw.name || '').trim().slice(0, 48);
  const age = clampAge(raw.age);
  const msg = String(raw.msg || '').trim().slice(0, 480);
  const from = String(raw.from || '').trim().slice(0, 48);
  if (!name || !age || !msg || !from) return null;

  const theme: ThemeId = THEMES[raw.theme as ThemeId] ? (raw.theme as ThemeId) : 'rose-gold';
  const world: WorldId = WORLDS[raw.world as WorldId] ? (raw.world as WorldId) : 'observatory';
  const sound: SoundId = SOUNDS[raw.sound as SoundId] ? (raw.sound as SoundId) : 'piano';
  const intensity: IntensityId = INTENSITIES[raw.intensity as IntensityId]
    ? (raw.intensity as IntensityId)
    : 'festive';
  const gift: GiftId = GIFTS[raw.gift as GiftId] ? (raw.gift as GiftId) : 'mochi-bunny';
  const secretRaw = typeof raw.secret === 'string' ? raw.secret.trim().slice(0, 160) : '';
  const secret = secretRaw || DEFAULT_SECRET_GIFT;
  const games = typeof raw.games === 'boolean' ? raw.games : true;
  const photos = normalizePhotos(raw.photos);

  return {
    name,
    age,
    theme,
    msg,
    from,
    world,
    sound,
    intensity,
    gift,
    secret,
    games,
    ...(photos.length > 0 ? { photos } : {}),
  };
}

export function encodeWishPayload(payload: Partial<WishPayload>): string {
  const normalized = normalizeWishPayload(payload as Record<string, unknown>);
  if (!normalized) {
    throw new Error('Cannot encode invalid wish payload');
  }
  // Emit compact JSON; preserve all selected Studio presets
  return utf8ToBase64Url(JSON.stringify(normalized));
}

export function decodeWishPayload(encoded: string): WishPayload | null {
  if (!encoded || typeof encoded !== 'string') return null;
  try {
    const json = base64UrlToUtf8(encoded.trim());
    const parsed = JSON.parse(json);
    return normalizeWishPayload(parsed);
  } catch {
    return null;
  }
}

export const WISH_ID_RE = /^[a-zA-Z0-9_-]{10,64}$/;

export function isValidWishId(id: unknown): id is string {
  return typeof id === 'string' && WISH_ID_RE.test(id);
}

export function generateWishId(): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-';
  const len = 18;
  let out = 'w_';
  const bytes = new Uint8Array(len);
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < len; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  for (let i = 0; i < len; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

export function extractWishIdFromUrl(searchStr: string, hashStr: string): string | null {
  try {
    const params = new URLSearchParams(searchStr || '');
    const idParam = params.get('id')?.trim();
    if (isValidWishId(idParam)) return idParam;

    if (hashStr) {
      const cleanHash = hashStr.replace(/^#/, '');
      if (cleanHash.startsWith('id=')) {
        const raw = cleanHash.slice(3).trim();
        if (isValidWishId(raw)) return raw;
      } else {
        const hashParams = new URLSearchParams(cleanHash);
        const hId = hashParams.get('id')?.trim();
        if (isValidWishId(hId)) return hId;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function extractWishFromUrl(searchStr: string, hashStr: string): WishPayload | null {
  try {
    const params = new URLSearchParams(searchStr || '');
    const q = params.get('w');
    if (q) {
      const decoded = decodeWishPayload(q);
      if (decoded) return decoded;
    }
    if (hashStr) {
      const cleanHash = hashStr.replace(/^#/, '');
      if (cleanHash.startsWith('w=')) {
        const decoded = decodeWishPayload(cleanHash.slice(2));
        if (decoded) return decoded;
      } else {
        const hashParams = new URLSearchParams(cleanHash);
        const h = hashParams.get('w');
        if (h) {
          const decoded = decodeWishPayload(h);
          if (decoded) return decoded;
        }
        const direct = decodeWishPayload(cleanHash);
        if (direct) return direct;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export interface SpringState {
  current: number;
  velocity: number;
}

export function stepSpring(
  spring: SpringState,
  target: number,
  stiffness = 0.14,
  damping = 0.82
): SpringState {
  spring.velocity += (target - spring.current) * stiffness;
  spring.velocity *= damping;
  spring.current += spring.velocity;
  return spring;
}

export function computePullTension(rawDelta: number): number {
  const clamped = Math.max(0, rawDelta);
  return clamped * 0.72 - Math.min(clamped, 240) * 0.08;
}

export const STAGE_MUSIC_LEVELS: Record<StageId, number> = {
  STAGE_0_CREATOR: 0.2,
  STAGE_1_BALLOONS: 0.22,
  MINIGAME_PINATA: 0.28,
  STAGE_2_CAKE: 0.21,
  STAGE_3_PULLCORD: 0.12,
  MINIGAME_LANTERNS: 0.28,
  STAGE_4_GIFT: 0.25,
  STAGE_4B_PLUSH: 0.29,
  STAGE_5_CARD: 0.34,
};

export function getStageMusicGain(stage: string): number {
  const level = STAGE_MUSIC_LEVELS[stage as StageId];
  return typeof level === 'number' ? level : 0.22;
}

export type BgTrackId =
  | 'prelude'
  | 'breeze'
  | 'carnival'
  | 'candlelight'
  | 'hush'
  | 'lanterns'
  | 'anticipation'
  | 'unboxing'
  | 'finale';

export interface BgTrackSpec {
  id: BgTrackId;
  label: string;
  chordMidi: number[];
  motifMidi: number[];
  tempoBpm: number;
  cutoffHz: number;
  bgGain: number;
  crossfadeSec: number;
}

export const STAGE_BG_TRACKS: Record<StageId, BgTrackSpec> = {
  STAGE_0_CREATOR: {
    id: 'prelude',
    label: 'Essential Prelude',
    chordMidi: [48, 55, 64],
    motifMidi: [60, 64, 67, 71],
    tempoBpm: 72,
    cutoffHz: 720,
    bgGain: 0.14,
    crossfadeSec: 1.4,
  },
  STAGE_1_BALLOONS: {
    id: 'breeze',
    label: 'Sunlit Breeze',
    chordMidi: [48, 60, 67, 71],
    motifMidi: [60, 64, 67, 71, 74, 72],
    tempoBpm: 94,
    cutoffHz: 1450,
    bgGain: 0.18,
    crossfadeSec: 1.4,
  },
  MINIGAME_PINATA: {
    id: 'carnival',
    label: 'Fiesta Pulse',
    chordMidi: [48, 55, 64, 69],
    motifMidi: [60, 67, 64, 72, 69, 76],
    tempoBpm: 112,
    cutoffHz: 1850,
    bgGain: 0.2,
    crossfadeSec: 1.2,
  },
  STAGE_2_CAKE: {
    id: 'candlelight',
    label: 'Candlelight Reverie',
    chordMidi: [45, 57, 60, 64],
    motifMidi: [64, 69, 72, 69, 64, 60],
    tempoBpm: 68,
    cutoffHz: 940,
    bgGain: 0.16,
    crossfadeSec: 1.6,
  },
  STAGE_3_PULLCORD: {
    id: 'hush',
    label: 'Midnight Hush',
    chordMidi: [45, 52, 64],
    motifMidi: [64, 69, 64],
    tempoBpm: 56,
    cutoffHz: 460,
    bgGain: 0.11,
    crossfadeSec: 1.4,
  },
  MINIGAME_LANTERNS: {
    id: 'lanterns',
    label: 'Sky Lantern Drift',
    chordMidi: [41, 57, 65, 72],
    motifMidi: [62, 67, 71, 74, 79, 74],
    tempoBpm: 90,
    cutoffHz: 1750,
    bgGain: 0.19,
    crossfadeSec: 1.4,
  },
  STAGE_4_GIFT: {
    id: 'anticipation',
    label: 'Velvet Anticipation',
    chordMidi: [43, 55, 62, 67],
    motifMidi: [62, 67, 71, 74, 71, 67],
    tempoBpm: 80,
    cutoffHz: 1280,
    bgGain: 0.18,
    crossfadeSec: 1.4,
  },
  STAGE_4B_PLUSH: {
    id: 'unboxing',
    label: 'Plush Toy Parade',
    chordMidi: [48, 60, 64, 69],
    motifMidi: [72, 76, 79, 84, 79, 76],
    tempoBpm: 102,
    cutoffHz: 1950,
    bgGain: 0.21,
    crossfadeSec: 1.2,
  },
  STAGE_5_CARD: {
    id: 'finale',
    label: 'Grand Celebration',
    chordMidi: [48, 60, 64, 67, 72],
    motifMidi: [60, 67, 72, 76, 79, 76, 72],
    tempoBpm: 98,
    cutoffHz: 2200,
    bgGain: 0.24,
    crossfadeSec: 1.6,
  },
};

export function getStageBgTrack(stage: string): BgTrackSpec {
  return STAGE_BG_TRACKS[stage as StageId] || STAGE_BG_TRACKS.STAGE_1_BALLOONS;
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (Number(midi) - 69) / 12);
}

export const PIANO_LOOP_BEATS = 32;
export const PIANO_SEQUENCE = [
  { beat: 0, midi: 48, dur: 4.5, vel: 0.34 },
  { beat: 0, midi: 60, dur: 2.2, vel: 0.3 },
  { beat: 1, midi: 64, dur: 2.2, vel: 0.33 },
  { beat: 2, midi: 67, dur: 2.4, vel: 0.38 },
  { beat: 3.5, midi: 71, dur: 2.6, vel: 0.42 },
  { beat: 5, midi: 67, dur: 2.2, vel: 0.32 },
  { beat: 6.5, midi: 64, dur: 2.0, vel: 0.28 },

  { beat: 8, midi: 45, dur: 4.5, vel: 0.33 },
  { beat: 8, midi: 57, dur: 2.2, vel: 0.29 },
  { beat: 9, midi: 64, dur: 2.2, vel: 0.34 },
  { beat: 10, midi: 69, dur: 2.5, vel: 0.4 },
  { beat: 11.5, midi: 72, dur: 2.8, vel: 0.44 },
  { beat: 13, midi: 69, dur: 2.2, vel: 0.33 },
  { beat: 14.5, midi: 64, dur: 2.0, vel: 0.28 },

  { beat: 16, midi: 41, dur: 4.5, vel: 0.34 },
  { beat: 16, midi: 57, dur: 2.2, vel: 0.3 },
  { beat: 17, midi: 60, dur: 2.2, vel: 0.34 },
  { beat: 18, midi: 64, dur: 2.4, vel: 0.38 },
  { beat: 19.5, midi: 69, dur: 2.6, vel: 0.42 },
  { beat: 21, midi: 67, dur: 2.2, vel: 0.34 },
  { beat: 22.5, midi: 64, dur: 2.0, vel: 0.29 },

  { beat: 24, midi: 43, dur: 4.5, vel: 0.34 },
  { beat: 24, midi: 59, dur: 2.2, vel: 0.3 },
  { beat: 25, midi: 62, dur: 2.2, vel: 0.33 },
  { beat: 26.5, midi: 69, dur: 2.8, vel: 0.35 },
  { beat: 28, midi: 67, dur: 3.2, vel: 0.34 },
  { beat: 29.5, midi: 64, dur: 2.6, vel: 0.29 },
  { beat: 30.5, midi: 60, dur: 2.4, vel: 0.24 },
];

export const SYNTHWAVE_SEQUENCE = [
  // Rolling analog bassline + shimmering lead arps across 32 beats
  { beat: 0, midi: 36, dur: 0.45, vel: 0.48 },
  { beat: 0, midi: 60, dur: 3.5, vel: 0.32 },
  { beat: 0.5, midi: 36, dur: 0.4, vel: 0.38 },
  { beat: 1, midi: 48, dur: 0.45, vel: 0.44 },
  { beat: 1.5, midi: 36, dur: 0.4, vel: 0.38 },
  { beat: 2, midi: 67, dur: 1.2, vel: 0.36 },
  { beat: 2.5, midi: 36, dur: 0.4, vel: 0.42 },
  { beat: 3, midi: 71, dur: 1.4, vel: 0.4 },
  { beat: 4, midi: 36, dur: 0.45, vel: 0.46 },
  { beat: 5, midi: 48, dur: 0.45, vel: 0.42 },
  { beat: 6, midi: 72, dur: 1.6, vel: 0.44 },
  { beat: 7, midi: 67, dur: 1.0, vel: 0.34 },
  { beat: 8, midi: 33, dur: 0.45, vel: 0.48 },
  { beat: 8, midi: 64, dur: 3.5, vel: 0.32 },
  { beat: 9, midi: 45, dur: 0.45, vel: 0.42 },
  { beat: 10, midi: 69, dur: 1.5, vel: 0.4 },
  { beat: 11, midi: 72, dur: 1.4, vel: 0.42 },
  { beat: 12, midi: 33, dur: 0.45, vel: 0.45 },
  { beat: 13.5, midi: 76, dur: 1.8, vel: 0.45 },
  { beat: 15, midi: 71, dur: 1.0, vel: 0.35 },
  { beat: 16, midi: 29, dur: 0.45, vel: 0.48 },
  { beat: 16, midi: 60, dur: 3.5, vel: 0.34 },
  { beat: 17, midi: 41, dur: 0.45, vel: 0.42 },
  { beat: 18, midi: 65, dur: 1.5, vel: 0.4 },
  { beat: 19.5, midi: 69, dur: 1.5, vel: 0.42 },
  { beat: 21, midi: 72, dur: 2.0, vel: 0.44 },
  { beat: 24, midi: 31, dur: 0.45, vel: 0.48 },
  { beat: 24, midi: 62, dur: 3.5, vel: 0.34 },
  { beat: 25, midi: 43, dur: 0.45, vel: 0.42 },
  { beat: 26.5, midi: 67, dur: 1.6, vel: 0.4 },
  { beat: 28, midi: 71, dur: 2.2, vel: 0.42 },
  { beat: 30, midi: 74, dur: 1.8, vel: 0.38 },
];

export const MUSIC_BOX_SEQUENCE = [
  { beat: 0, midi: 72, dur: 1.6, vel: 0.36 },
  { beat: 0, midi: 60, dur: 3.5, vel: 0.24 },
  { beat: 1, midi: 76, dur: 1.6, vel: 0.34 },
  { beat: 2, midi: 79, dur: 1.8, vel: 0.4 },
  { beat: 3.5, midi: 83, dur: 2.0, vel: 0.42 },
  { beat: 5, midi: 79, dur: 1.6, vel: 0.34 },
  { beat: 6.5, midi: 76, dur: 1.8, vel: 0.32 },

  { beat: 8, midi: 65, dur: 3.5, vel: 0.24 },
  { beat: 8, midi: 77, dur: 1.6, vel: 0.36 },
  { beat: 9.5, midi: 81, dur: 1.6, vel: 0.38 },
  { beat: 11, midi: 84, dur: 2.2, vel: 0.44 },
  { beat: 13, midi: 81, dur: 1.6, vel: 0.36 },
  { beat: 14.5, midi: 77, dur: 1.8, vel: 0.3 },

  { beat: 16, midi: 64, dur: 3.5, vel: 0.24 },
  { beat: 16, midi: 76, dur: 1.6, vel: 0.36 },
  { beat: 17.5, midi: 79, dur: 1.6, vel: 0.38 },
  { beat: 19, midi: 83, dur: 2.0, vel: 0.42 },
  { beat: 21, midi: 79, dur: 1.6, vel: 0.36 },
  { beat: 22.5, midi: 74, dur: 1.8, vel: 0.32 },

  { beat: 24, midi: 67, dur: 3.5, vel: 0.24 },
  { beat: 24, midi: 74, dur: 1.6, vel: 0.35 },
  { beat: 25.5, midi: 79, dur: 1.8, vel: 0.38 },
  { beat: 27, midi: 83, dur: 2.0, vel: 0.4 },
  { beat: 29, midi: 84, dur: 2.5, vel: 0.44 },
  { beat: 30.5, midi: 79, dur: 1.8, vel: 0.32 },
];

export const ORCHESTRAL_SEQUENCE = [
  { beat: 0, midi: 48, dur: 7.5, vel: 0.36 },
  { beat: 0, midi: 60, dur: 7.5, vel: 0.3 },
  { beat: 0, midi: 67, dur: 7.5, vel: 0.32 },
  { beat: 2, midi: 76, dur: 2.5, vel: 0.38 },
  { beat: 5, midi: 79, dur: 2.5, vel: 0.42 },
  { beat: 8, midi: 45, dur: 7.5, vel: 0.35 },
  { beat: 8, midi: 57, dur: 7.5, vel: 0.3 },
  { beat: 8, midi: 64, dur: 7.5, vel: 0.32 },
  { beat: 10, midi: 72, dur: 2.6, vel: 0.4 },
  { beat: 13, midi: 76, dur: 2.6, vel: 0.42 },
  { beat: 16, midi: 41, dur: 7.5, vel: 0.36 },
  { beat: 16, midi: 57, dur: 7.5, vel: 0.3 },
  { beat: 16, midi: 65, dur: 7.5, vel: 0.32 },
  { beat: 18, midi: 74, dur: 2.5, vel: 0.38 },
  { beat: 21, midi: 77, dur: 2.5, vel: 0.42 },
  { beat: 24, midi: 43, dur: 7.5, vel: 0.36 },
  { beat: 24, midi: 59, dur: 7.5, vel: 0.3 },
  { beat: 24, midi: 67, dur: 7.5, vel: 0.32 },
  { beat: 26, midi: 79, dur: 3.0, vel: 0.44 },
  { beat: 29.5, midi: 74, dur: 2.4, vel: 0.36 },
];

export function getFireworkPalette(themeId: string): string[] {
  const theme = getTheme(themeId);
  return [theme.accentHighlight, theme.accent, '#F2D593', '#FFF5D6', '#FFFFFF'];
}

export interface FireworkSparkSpec {
  angle: number;
  speed: number;
  drag: number;
  gravity: number;
  maxLife: number;
  size: number;
  twinkle: boolean;
}

export function createFireworkBurstSpecs(style: string, count = 68): FireworkSparkSpec[] {
  const specs: FireworkSparkSpec[] = [];
  const normalizedStyle =
    style === 'willow' || style === 'ring' || style === 'heart' || style === 'peony'
      ? style
      : 'chrysanthemum';

  for (let i = 0; i < count; i++) {
    const frac = i / count;
    if (normalizedStyle === 'heart') {
      const t = frac * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      const angle = Math.atan2(hy, hx);
      const speed = Math.max(70, Math.hypot(hx, hy) * 14.5);
      specs.push({
        angle,
        speed,
        drag: 0.96,
        gravity: 88,
        maxLife: 1.42 + (i % 4) * 0.08,
        size: i % 2 === 0 ? 2.6 : 2.1,
        twinkle: true,
      });
    } else if (normalizedStyle === 'peony') {
      const isInner = i % 2 === 0;
      const angle = frac * Math.PI * 2 + (isInner ? 0.03 : -0.03);
      const speed = isInner ? 135 + ((i * 29) % 75) : 230 + ((i * 41) % 85);
      specs.push({
        angle,
        speed,
        drag: 0.964,
        gravity: 112,
        maxLife: isInner ? 1.15 : 1.45,
        size: isInner ? 2.2 : 2.75,
        twinkle: !isInner || i % 4 === 0,
      });
    } else if (normalizedStyle === 'ring') {
      const isInner = i % 3 === 0;
      const angle = frac * Math.PI * 2;
      const speed = isInner ? 155 : 275;
      specs.push({
        angle,
        speed: speed * (0.94 + (i % 5) * 0.03),
        drag: 0.965,
        gravity: 115,
        maxLife: isInner ? 1.05 : 1.35,
        size: isInner ? 2.1 : 2.8,
        twinkle: true,
      });
    } else if (normalizedStyle === 'willow') {
      const angle = frac * Math.PI * 2 + (i % 2 === 0 ? 0.04 : -0.04);
      const speed = 110 + ((i * 37) % 140);
      specs.push({
        angle,
        speed,
        drag: 0.955,
        gravity: 175,
        maxLife: 1.55 + ((i * 19) % 45) / 100,
        size: 2.3,
        twinkle: i % 2 === 0,
      });
    } else {
      const angle = frac * Math.PI * 2 + ((i % 7) - 3) * 0.035;
      const speed = 95 + ((i * 53) % 235);
      specs.push({
        angle,
        speed,
        drag: 0.962,
        gravity: 130,
        maxLife: 1.15 + ((i * 23) % 50) / 100,
        size: 2.0 + (i % 3) * 0.65,
        twinkle: i % 3 === 0,
      });
    }
  }
  return specs;
}

export function getCandleDarkness(remainingLit: number, totalCandles = 5): number {
  const total = Math.max(1, totalCandles);
  const remaining = Math.max(0, Math.min(total, remainingLit));
  const ratio = (total - remaining) / total;
  return Number(Math.pow(ratio, 0.92).toFixed(3));
}

export function computeBalloonWind(
  tSec: number,
  x: number,
  y: number,
  phase = 0
): { windX: number; windY: number } {
  const t = Number(tSec) || 0;
  const px = Number(x) || 0;
  const py = Number(y) || 0;
  const ph = Number(phase) || 0;
  const globalBreeze = Math.sin(t * 0.34) * 14 + Math.sin(t * 0.79 + 1.1) * 7;
  const spatialGust = Math.sin(t * 0.52 - px * 0.0045 + py * 0.002) * 9;
  const flutter = Math.cos(t * 0.95 + ph) * 5;
  const windX = globalBreeze + spatialGust + flutter;
  const windY = Math.cos(t * 0.41 + px * 0.003 + ph * 0.4) * 4.5;
  return { windX, windY };
}

export interface BalloonFieldSpec {
  x: number;
  y: number;
  r: number;
  sizeScale: number;
  floatSpeed: number;
  bobSpeed: number;
  bobPhase: number;
  bobAmp: number;
  driftSpeed: number;
  driftPhase: number;
  driftAmpX: number;
  windFactor: number;
  springStiffness: number;
  springDamping: number;
  tilt: number;
  stringLen: number;
  colorIndex: number;
  faceVariant: 0 | 1 | 2 | 3;
  isGolden: boolean;
}

export function createBalloonFieldSpecs(
  total: number,
  vw: number,
  vh: number,
  rng: () => number = Math.random
): BalloonFieldSpec[] {
  const count = Math.max(0, Math.round(total));
  if (count === 0) return [];

  const safeVw = Math.max(260, vw);
  const safeVh = Math.max(360, vh);
  const isCompactViewport = safeVw < 640;
  const topSafe = isCompactViewport ? 128 : 124;
  const bottomSafe = isCompactViewport ? 196 : 154;
  const sideSafe = 24;
  const usableW = Math.max(220, safeVw - sideSafe * 2);
  const usableH = Math.max(220, safeVh - topSafe - bottomSafe);

  const aspect = usableW / usableH;
  const cols = Math.max(1, Math.min(count, Math.ceil(Math.sqrt(count * aspect))));
  const rows = Math.max(1, Math.ceil(count / cols));
  const cellW = usableW / cols;
  const cellH = usableH / rows;

  const cellIndices = Array.from({ length: cols * rows }, (_, idx) => idx);
  for (let i = cellIndices.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [cellIndices[i], cellIndices[j]] = [cellIndices[j], cellIndices[i]];
  }

  const colorOffset = Math.floor(rng() * 4);
  const goldenIdx = count >= 2 ? Math.floor(rng() * count) : -1;
  const maxRadiusCap = isCompactViewport ? 88 : 122;
  const idealR = Math.min(cellW * 0.56, cellH * 0.54);
  const maxSafeR = Math.min(maxRadiusCap, Math.max(46, cellW * 0.58), usableW * 0.34, usableH * 0.34);
  const baseR = Math.max(30, Math.min(maxSafeR, idealR));

  const specs: BalloonFieldSpec[] = [];
  for (let i = 0; i < count; i++) {
    const cellIdx = cellIndices[i % cellIndices.length];
    const col = cellIdx % cols;
    const row = Math.floor(cellIdx / cols) % rows;

    const sizeScale = 0.74 + rng() * 0.68;
    const r = Math.max(26, Math.min(maxRadiusCap, usableW * 0.34, usableH * 0.34, baseR * sizeScale));
    const floatSpeed = 0.55 + rng() * 1.3;
    const bobSpeed = (0.7 + rng() * 1.45) * (0.85 + floatSpeed * 0.18);
    const bobAmp = (8 + rng() * 13) * (0.8 + floatSpeed * 0.22);
    const driftSpeed = (0.38 + rng() * 0.78) * floatSpeed;
    const driftAmpX = 6 + rng() * 16;

    const staggerY = rows === 1 ? (i % 2 === 0 ? -0.12 : 0.12) * usableH : 0;
    const rawX = sideSafe + (col + 0.5) * cellW + (rng() - 0.5) * cellW * 0.72;
    const rawY = topSafe + (row + 0.5) * cellH + staggerY + (rng() - 0.5) * cellH * 0.68;

    const x = Math.max(sideSafe + r, Math.min(safeVw - sideSafe - r, rawX));
    const y = Math.max(topSafe + r, Math.min(safeVh - bottomSafe - r, rawY));
    const isGolden = i === goldenIdx;
    const faceVariant = isGolden ? 3 : ((Math.floor(rng() * 3)) as 0 | 1 | 2);

    specs.push({
      x,
      y,
      r,
      sizeScale,
      floatSpeed,
      bobSpeed,
      bobPhase: rng() * Math.PI * 2,
      bobAmp,
      driftSpeed,
      driftPhase: rng() * Math.PI * 2,
      driftAmpX,
      windFactor: (0.75 + rng() * 0.7) * (1.15 - (r / 126) * 0.35),
      springStiffness: 0.026 + floatSpeed * 0.018,
      springDamping: 0.83 + (1.85 - floatSpeed) * 0.032,
      tilt: (rng() - 0.5) * 0.2,
      stringLen: Math.min(118, Math.max(44, r * (0.86 + rng() * 0.38))),
      colorIndex: (i + colorOffset + Math.floor(rng() * 3)) % 4,
      faceVariant,
      isGolden,
    });
  }

  // Layer smaller background balloons behind larger foreground balloons
  specs.sort((a, b) => a.r - b.r);
  return specs;
}

export function getNextStage(current: StageId, gamesEnabled: boolean): StageId {
  switch (current) {
    case 'STAGE_0_CREATOR':
      return 'STAGE_1_BALLOONS';
    case 'STAGE_1_BALLOONS':
      return gamesEnabled ? 'MINIGAME_PINATA' : 'STAGE_2_CAKE';
    case 'MINIGAME_PINATA':
      return 'STAGE_2_CAKE';
    case 'STAGE_2_CAKE':
      return 'STAGE_3_PULLCORD';
    case 'STAGE_3_PULLCORD':
      return gamesEnabled ? 'MINIGAME_LANTERNS' : 'STAGE_4_GIFT';
    case 'MINIGAME_LANTERNS':
      return 'STAGE_4_GIFT';
    case 'STAGE_4_GIFT':
      return 'STAGE_4B_PLUSH';
    case 'STAGE_4B_PLUSH':
      return 'STAGE_5_CARD';
    default:
      return 'STAGE_0_CREATOR';
  }
}

export const WishCore = {
  THEMES,
  WORLDS,
  SOUNDS,
  INTENSITIES,
  GIFTS,
  MAX_RECIPIENT_PHOTOS,
  MAX_PHOTO_DATA_URL_LENGTH,
  getTheme,
  getWorld,
  getSoundSpec,
  getIntensitySpec,
  getGift,
  getThemeCssVariables,
  applyThemeCssVariables,
  clampAge,
  getBalloonRenderCount,
  getOrdinal,
  normalizePhotoSrc,
  normalizePhotos,
  getNextPhotoIndex,
  normalizeWishPayload,
  encodeWishPayload,
  decodeWishPayload,
  isValidWishId,
  generateWishId,
  extractWishIdFromUrl,
  extractWishFromUrl,
  stepSpring,
  computePullTension,
  getCandleDarkness,
  computeBalloonWind,
  createBalloonFieldSpecs,
  getNextStage,
  STAGE_MUSIC_LEVELS,
  getStageMusicGain,
  STAGE_BG_TRACKS,
  getStageBgTrack,
  midiToFreq,
  PIANO_LOOP_BEATS,
  MUSIC_BOX_SEQUENCE,
  PIANO_SEQUENCE,
  SYNTHWAVE_SEQUENCE,
  ORCHESTRAL_SEQUENCE,
  getFireworkPalette,
  createFireworkBurstSpecs,
};

export default WishCore;
