// Voice catalog for Kinovoice: signature personas, real Edge speakers, languages,
// accents, emotions and the voice-design matcher.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));

const normalizeName = (name) => String(name).replace(/([a-z])(Multilingual)$/, '$1 $2');

export const ENGINE_VOICES = JSON.parse(fs.readFileSync(path.join(HERE, 'voices.json'), 'utf8')).map((v) => ({
  ...v,
  name: normalizeName(v.name),
}));
export const ENGINE_MAP = new Map(ENGINE_VOICES.map((v) => [v.id, v]));
export const ENGINE_LOCALES = new Set(ENGINE_VOICES.map((v) => v.locale));

export const PERSONAS = JSON.parse(fs.readFileSync(path.join(HERE, 'library.json'), 'utf8')).map((p) => ({
  ...p,
  speaker: normalizeName(p.speaker),
}));
export const PERSONA_MAP = new Map(PERSONAS.map((p) => [p.id, p]));

// ---------------------------------------------------------------------------
// Languages and accents. Only accents with a real Edge voice are enabled.
// Unsupported accents are listed as "missing" so the UI can show the limit.
// ---------------------------------------------------------------------------
export const LANGUAGES = [
  {
    code: 'de', label: 'Deutsch', enLabel: 'German',
    accents: [
      { locale: 'de-DE', label: 'Standard German (Hochdeutsch)' },
      { locale: 'de-AT', label: 'Austrian German' },
      { locale: 'de-CH', label: 'Swiss German' },
    ],
    missing: ['Berlin German', 'Bavarian German', 'Northern German', 'Rhineland German', 'Saxon German'],
  },
  {
    code: 'en', label: 'English', enLabel: 'English',
    accents: [
      { locale: 'en-US', label: 'American English' },
      { locale: 'en-GB', label: 'British English' },
      { locale: 'en-AU', label: 'Australian English' },
      { locale: 'en-IE', label: 'Irish English' },
      { locale: 'en-CA', label: 'Canadian English' },
      { locale: 'en-ZA', label: 'South African English' },
      { locale: 'en-NZ', label: 'New Zealand English' },
      { locale: 'en-IN', label: 'Indian English' },
      { locale: 'en-NG', label: 'Nigerian English' },
      { locale: 'en-KE', label: 'Kenyan English' },
      { locale: 'en-SG', label: 'Singapore English' },
      { locale: 'en-HK', label: 'Hong Kong English' },
      { locale: 'en-PH', label: 'Philippine English' },
      { locale: 'en-TZ', label: 'Tanzanian English' },
    ],
    missing: ['Scottish English', 'New York accent', 'Southern US accent'],
  },
  {
    code: 'ar', label: 'Arabic', enLabel: 'Arabic',
    accents: [
      { locale: 'ar-SA', label: 'Modern Standard Arabic (MSA)' },
      { locale: 'ar-EG', label: 'Egyptian Arabic' },
      { locale: 'ar-AE', label: 'Gulf Arabic' },
      { locale: 'ar-IQ', label: 'Iraqi Arabic' },
      { locale: 'ar-LB', label: 'Levantine Arabic' },
      { locale: 'ar-MA', label: 'Moroccan Arabic' },
    ],
    missing: [],
  },
  { code: 'tr', label: 'Türkçe', enLabel: 'Turkish', accents: [{ locale: 'tr-TR', label: 'Turkish' }], missing: [] },
  { code: 'fr', label: 'Français', enLabel: 'French', accents: [{ locale: 'fr-FR', label: 'French' }], missing: [] },
  {
    code: 'es', label: 'Español', enLabel: 'Spanish',
    accents: [
      { locale: 'es-ES', label: 'Spanish (Spain)' },
      { locale: 'es-MX', label: 'Mexican Spanish' },
    ],
    missing: [],
  },
  { code: 'it', label: 'Italiano', enLabel: 'Italian', accents: [{ locale: 'it-IT', label: 'Italian' }], missing: [] },
  {
    code: 'pt', label: 'Português', enLabel: 'Portuguese',
    accents: [
      { locale: 'pt-PT', label: 'Portuguese (Portugal)' },
      { locale: 'pt-BR', label: 'Brazilian Portuguese' },
    ],
    missing: [],
  },
  { code: 'ru', label: 'Русский', enLabel: 'Russian', accents: [{ locale: 'ru-RU', label: 'Russian' }], missing: [] },
  { code: 'pl', label: 'Polski', enLabel: 'Polish', accents: [{ locale: 'pl-PL', label: 'Polish' }], missing: [] },
  { code: 'nl', label: 'Nederlands', enLabel: 'Dutch', accents: [{ locale: 'nl-NL', label: 'Dutch' }], missing: [] },
  { code: 'sv', label: 'Svenska', enLabel: 'Swedish', accents: [{ locale: 'sv-SE', label: 'Swedish' }], missing: [] },
  { code: 'no', label: 'Norsk', enLabel: 'Norwegian', accents: [{ locale: 'nb-NO', label: 'Norwegian' }], missing: [] },
  { code: 'da', label: 'Dansk', enLabel: 'Danish', accents: [{ locale: 'da-DK', label: 'Danish' }], missing: [] },
  { code: 'ja', label: '日本語', enLabel: 'Japanese', accents: [{ locale: 'ja-JP', label: 'Japanese' }], missing: [] },
  { code: 'ko', label: '한국어', enLabel: 'Korean', accents: [{ locale: 'ko-KR', label: 'Korean' }], missing: [] },
  { code: 'zh', label: '中文', enLabel: 'Chinese', accents: [{ locale: 'zh-CN', label: 'Mandarin Chinese' }], missing: [] },
  { code: 'hi', label: 'हिन्दी', enLabel: 'Hindi', accents: [{ locale: 'hi-IN', label: 'Hindi' }], missing: [] },
  { code: 'ur', label: 'اردو', enLabel: 'Urdu', accents: [{ locale: 'ur-PK', label: 'Urdu' }], missing: [] },
  { code: 'vi', label: 'Tiếng Việt', enLabel: 'Vietnamese', accents: [{ locale: 'vi-VN', label: 'Vietnamese' }], missing: [] },
  { code: 'el', label: 'Ελληνικά', enLabel: 'Greek', accents: [{ locale: 'el-GR', label: 'Greek' }], missing: [] },
];

export const ACCENT_INDEX = new Map();
for (const lang of LANGUAGES) {
  for (const a of lang.accents) {
    ACCENT_INDEX.set(a.locale, { ...a, lang: lang.code, langLabel: lang.label, enLabel: lang.enLabel });
  }
}

export const LANGUAGES_PUBLIC = LANGUAGES.map(({ code, label, enLabel, accents, missing }) => ({
  code,
  label,
  enLabel,
  accents: accents.map((a) => ({ locale: a.locale, label: a.label })),
  missing,
}));

export function isLocale(locale) {
  return typeof locale === 'string' && ACCENT_INDEX.has(locale);
}

export function localeLabel(locale) {
  return ACCENT_INDEX.get(locale)?.label || locale;
}

export function baseLang(locale) {
  return String(locale || 'en').split('-')[0];
}

// ---------------------------------------------------------------------------
// Emotion presets. Edge TTS has no native emotion styles, so a preset changes
// the real delivery parameters: speed, pitch, loudness and pause length.
// ---------------------------------------------------------------------------
export const EMOTIONS = [
  { id: 'neutral', label: 'Neutral', rate: 0, pitch: 0, volume: 0, pause: 0 },
  { id: 'happy', label: 'Happy', rate: 6, pitch: 4, volume: 4, pause: 0 },
  { id: 'extremely-happy', label: 'Extremely happy', rate: 12, pitch: 7, volume: 8, pause: 0 },
  { id: 'sad', label: 'Sad', rate: -14, pitch: -4, volume: -6, pause: 12 },
  { id: 'crying', label: 'Crying', rate: -20, pitch: -2, volume: -8, pause: 18 },
  { id: 'angry', label: 'Angry', rate: 6, pitch: 3, volume: 10, pause: 0 },
  { id: 'furious', label: 'Furious', rate: 12, pitch: 6, volume: 14, pause: 0 },
  { id: 'frustrated', label: 'Frustrated', rate: 3, pitch: -2, volume: 4, pause: 6 },
  { id: 'excited', label: 'Excited', rate: 14, pitch: 6, volume: 8, pause: 0 },
  { id: 'nervous', label: 'Nervous', rate: 8, pitch: 3, volume: -6, pause: 8 },
  { id: 'scared', label: 'Scared', rate: 10, pitch: 5, volume: -4, pause: 8 },
  { id: 'panicked', label: 'Panicked', rate: 18, pitch: 8, volume: 6, pause: 0 },
  { id: 'surprised', label: 'Surprised', rate: 6, pitch: 8, volume: 4, pause: 4 },
  { id: 'confused', label: 'Confused', rate: -4, pitch: 2, volume: 0, pause: 12 },
  { id: 'curious', label: 'Curious', rate: 2, pitch: 3, volume: 0, pause: 4 },
  { id: 'sarcastic', label: 'Sarcastic', rate: -6, pitch: -2, volume: 0, pause: 10 },
  { id: 'ironic', label: 'Ironic', rate: -4, pitch: 1, volume: 0, pause: 8 },
  { id: 'romantic', label: 'Romantic', rate: -10, pitch: -3, volume: -6, pause: 12 },
  { id: 'loving', label: 'Loving', rate: -8, pitch: -2, volume: -4, pause: 10 },
  { id: 'reassuring', label: 'Reassuring', rate: -8, pitch: -3, volume: -2, pause: 10 },
  { id: 'serious', label: 'Serious', rate: -6, pitch: -4, volume: 2, pause: 4 },
  { id: 'mysterious', label: 'Mysterious', rate: -12, pitch: -5, volume: -8, pause: 22 },
  { id: 'suspicious', label: 'Suspicious', rate: -8, pitch: -2, volume: -4, pause: 16 },
  { id: 'confident', label: 'Confident', rate: -2, pitch: -3, volume: 4, pause: 0 },
  { id: 'motivational', label: 'Motivational', rate: 6, pitch: 2, volume: 12, pause: 4 },
  { id: 'disappointed', label: 'Disappointed', rate: -12, pitch: -4, volume: -6, pause: 16 },
  { id: 'exhausted', label: 'Exhausted', rate: -18, pitch: -5, volume: -10, pause: 22 },
  { id: 'emotional', label: 'Emotional', rate: -6, pitch: 2, volume: 2, pause: 12 },
  { id: 'dramatic', label: 'Dramatic', rate: -10, pitch: 1, volume: 6, pause: 18 },
  { id: 'playful', label: 'Playful', rate: 10, pitch: 6, volume: 2, pause: 0 },
];
export const EMOTION_MAP = new Map(EMOTIONS.map((e) => [e.id, e]));

export const SAMPLES = {
  de: 'Hallo! Das ist meine Stimme. Ich spreche klar, ruhig und mit Gefühl.',
  en: 'Hello! This is my voice. I speak clearly, calmly and with feeling.',
  ar: 'مرحباً! هذا هو صوتي. أتحدث بوضوح وهدوء.',
  tr: 'Merhaba! Bu benim sesim. Net, sakin ve duygulu konuşurum.',
  fr: 'Bonjour ! Voici ma voix. Je parle clairement, calmement et avec émotion.',
  es: '¡Hola! Esta es mi voz. Hablo con claridad, calma y emoción.',
  it: 'Ciao! Questa è la mia voce. Parlo in modo chiaro, calmo ed espressivo.',
  pt: 'Olá! Esta é a minha voz. Falo com clareza, calma e emoção.',
  ru: 'Привет! Это мой голос. Я говорю чётко, спокойно и выразительно.',
  pl: 'Cześć! To mój głos. Mówię wyraźnie, spokojnie i z emocją.',
  nl: 'Hallo! Dit is mijn stem. Ik spreek duidelijk, rustig en met gevoel.',
  sv: 'Hej! Det här är min röst. Jag talar tydligt, lugnt och med känsla.',
  no: 'Hei! Dette er stemmen min. Jeg snakker tydelig, rolig og med følelse.',
  nb: 'Hei! Dette er stemmen min. Jeg snakker tydelig, rolig og med følelse.',
  da: 'Hej! Det er min stemme. Jeg taler klart, roligt og med følelse.',
  ja: 'こんにちは！これが私の声です。はっきりと、落ち着いて、感情を込めて話します。',
  ko: '안녕하세요! 제 목소리입니다. 또렷하고 차분하게, 감정을 담아 말합니다.',
  zh: '你好！这是我的声音。我吐字清晰，语调平稳，富有感情。',
  hi: 'नमस्ते! यह मेरी आवाज़ है। मैं साफ़, शांत और भावनाओं के साथ बोलता हूँ।',
  ur: 'سلام! یہ میری آواز ہے۔ میں واضح، پرسکون اور جذبات کے ساتھ بولتا ہوں۔',
  vi: 'Xin chào! Đây là giọng của tôi. Tôi nói rõ ràng, bình tĩnh và có cảm xúc.',
  el: 'Γεια σου! Αυτή είναι η φωνή μου. Μιλάω καθαρά, ήρεμα και με συναίσθημα.',
};

export const LIMITS = {
  engine: 'Microsoft Edge Neural TTS (edge-tts)',
  engineVoices: ENGINE_VOICES.length,
  nativeEmotions: false,
  voiceCloning: false,
  note: 'Edge TTS has no native emotion styles, no voice cloning and no breath or roughness controls. Kinovoice changes speed, pitch, loudness and pauses, and shows which real speaker is used.',
};

// ---------------------------------------------------------------------------
// Personal limits (sliders) and effective prosody.
// ---------------------------------------------------------------------------
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

export function clampInt(value, min, max, fallback = 0) {
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? clamp(n, min, max) : fallback;
}

export function parseSettings(body = {}) {
  return {
    rate: clampInt(body.rate, -40, 40, 0),
    pitch: clampInt(body.pitch, -25, 25, 0),
    volume: clampInt(body.volume, -30, 30, 0),
    pauses: clampInt(body.pauses, 0, 100, 0),
    emotion: EMOTION_MAP.has(String(body.emotion)) ? String(body.emotion) : 'neutral',
    intensity: clampInt(body.intensity, 0, 100, 80),
  };
}

export function composeProsody(base, settings) {
  const emo = EMOTION_MAP.get(settings.emotion) || EMOTIONS[0];
  const k = settings.intensity / 100;
  const rate = clamp(Math.round(base.rate + settings.rate + emo.rate * k), -50, 100);
  const pitch = clamp(Math.round(base.pitch + settings.pitch + emo.pitch * k), -60, 60);
  const volume = clamp(Math.round(base.volume + settings.volume + emo.volume * k), -90, 50);
  const pauseMs = Math.round(settings.pauses * 5 + emo.pause * 5 * k);
  return { rate, pitch, volume, pauseMs, emotion: emo.id };
}

// ---------------------------------------------------------------------------
// Real-speaker resolution: persona + accent locale -> real Edge voice.
// ---------------------------------------------------------------------------
export function resolveVoice(persona, locale) {
  let loc = isLocale(locale) ? locale : persona.locale;
  let pool = ENGINE_VOICES.filter((v) => v.locale === loc);
  if (!pool.length) {
    loc = persona.locale;
    pool = ENGINE_VOICES.filter((v) => v.locale === loc);
  }
  // English child voice: Ana is the only child speaker in the engine.
  if (persona.ageGroup === 'child' && loc === 'en-US') {
    const ana = pool.find((v) => v.id === 'en-US-AnaNeural');
    if (ana) return ana;
  }
  let genderPool = pool.filter((v) => v.gender === persona.gender);
  if (!genderPool.length) genderPool = pool;
  if (persona.locale === loc) {
    const own = genderPool.find((v) => v.id === persona.engineVoice);
    if (own) return own;
  }
  return genderPool[(persona.order - 1) % genderPool.length];
}

export function speakerOf(voice) {
  return {
    id: voice.id,
    name: normalizeName(voice.name),
    locale: voice.locale,
    localeName: voice.localeName,
  };
}

export function publicPersona(persona, locale) {
  const loc = isLocale(locale) ? locale : persona.locale;
  const ev = resolveVoice(persona, loc);
  return {
    id: persona.id,
    name: persona.name,
    category: persona.category,
    gender: persona.gender,
    age: persona.age,
    ageGroup: persona.ageGroup,
    description: persona.description,
    tags: persona.tags,
    home: { locale: persona.locale, accent: persona.accent, speaker: persona.speaker },
    speaker: speakerOf(ev),
    localized: ev.id !== persona.engineVoice,
    accentLabel: localeLabel(ev.locale),
    prosody: persona.prosody,
    sampleText: SAMPLES[baseLang(ev.locale)] || SAMPLES.en,
  };
}

export function listVoices(locale) {
  const loc = isLocale(locale) ? locale : 'en-US';
  return PERSONAS.map((p) => publicPersona(p, loc));
}

// ---------------------------------------------------------------------------
// Voice design: reads a free-text description and matches real speakers.
// It never clones a voice. Limits are returned as notes.
// ---------------------------------------------------------------------------
const ACCENT_WORDS = [
  [/berlin(er)?isch|berlin accent|berliner/, 'de-DE', 'Edge TTS has no Berlin German voice. Standard German (Hochdeutsch) was used.'],
  [/bavarian|bayrisch|bayerisch|münchnerisch/, 'de-DE', 'Edge TTS has no Bavarian German voice. Standard German (Hochdeutsch) was used.'],
  [/saxon|sächsisch/, 'de-DE', 'Edge TTS has no Saxon German voice. Standard German (Hochdeutsch) was used.'],
  [/northern german|norddeutsch/, 'de-DE', 'Edge TTS has no Northern German voice. Standard German (Hochdeutsch) was used.'],
  [/rhineland|rheinisch/, 'de-DE', 'Edge TTS has no Rhineland German voice. Standard German (Hochdeutsch) was used.'],
  [/austrian|österreichisch|austria|wien|viennese/, 'de-AT', null],
  [/swiss|schweizer|schweiz/, 'de-CH', null],
  [/hochdeutsch|standard german/, 'de-DE', null],
  [/british|britisch|england|london|received pronunciation/, 'en-GB', null],
  [/australian|australisch/, 'en-AU', null],
  [/irish|irisch/, 'en-IE', null],
  [/scottish|schottisch|scots|scotland|schottland/, 'en-GB', 'Edge TTS has no Scottish English voice. British English was used.'],
  [/south african|südafrika/, 'en-ZA', null],
  [/canadian|kanadisch/, 'en-CA', null],
  [/new york|new yorker/, 'en-US', 'Edge TTS has no New York accent voice. Standard American English was used.'],
  [/southern us|southern accent|texan|texas|südstaaten/, 'en-US', 'Edge TTS has no Southern US accent voice. Standard American English was used.'],
  [/american|amerikanisch/, 'en-US', null],
  [/modern standard arabic|standard arabic|\bmsa\b/, 'ar-SA', null],
  [/egyptian|ägyptisch/, 'ar-EG', null],
  [/gulf|golfstaaten/, 'ar-AE', null],
  [/iraqi|irakisch/, 'ar-IQ', null],
  [/levantine|syrian|libanese|libanesisch/, 'ar-LB', null],
  [/moroccan|marokkanisch/, 'ar-MA', null],
  [/mexican|mexikanisch/, 'es-MX', null],
  [/brazilian|brasilianisch/, 'pt-BR', null],
];

const LANGUAGE_WORDS = [
  ['de', /german|deutsch/],
  ['en', /english|englisch/],
  ['ar', /arabic|arabisch/],
  ['tr', /turkish|türkisch/],
  ['fr', /french|französisch/],
  ['es', /spanish|spanisch/],
  ['it', /italian|italienisch/],
  ['pt', /portuguese|portugiesisch/],
  ['ru', /russian|russisch/],
  ['pl', /polish|polnisch/],
  ['nl', /dutch|niederländisch|holländisch/],
  ['sv', /swedish|schwedisch/],
  ['no', /norwegian|norwegisch/],
  ['da', /danish|dänisch/],
  ['ja', /japanese|japanisch/],
  ['ko', /korean|koreanisch/],
  ['zh', /mandarin|chinese|chinesisch/],
  ['hi', /hindi/],
  ['ur', /urdu/],
  ['vi', /vietnamese|vietnamesisch/],
  ['el', /greek|griechisch/],
];

const TRAIT_WORDS = [
  ['deep', /deep|tief|low[- ]pitched|low voice|bass|baritone|sonor/],
  ['bright', /high[- ]pitched|high voice|bright|squeaky|hell|pieps/],
  ['rough', /husky|raspy|rasp\b|rough|gravelly|smoky|scratchy|kratzig|heiser|rauchig|(^|[^a-zäöüß])rau(e|er|es|en)?([^a-zäöüß]|$)/],
  ['soft', /soft|gentle|airy|breathy|sanft|weich|zart|luftig/],
  ['whisper', /whisper|asmr|flüstern|geflüstert/],
  ['warm', /warm|friendly|kind|herzlich|freundlich|liebevoll/],
  ['fast', /fast|quick|rapid|energetic|schnell|zügig|energie|dynamisch/],
  ['slow', /slow|calm|unhurried|langsam|ruhig|gemütlich/],
  ['casual', /casual|conversational|natural|relaxed|locker|natürlich|entspannt|umgangssprachlich|alltäglich/],
  ['dramatic', /dramatic|cinematic|theatrical|epic|dramatisch|filmisch/],
  ['narrator', /narrator|storyteller|documentary|erzähler|erzählen|doku/],
  ['professional', /professional|news|anchor|formal|clear|polished|professionell|nachrichten|sachlich|deutlich/],
  ['playful', /playful|funny|comedic|cartoon|verspielt|lustig|witzig|comic/],
  ['mysterious', /mysterious|dark|villain|sinister|mysteriös|böse|gruselig|horror/],
  ['romantic', /romantic|intimate|tender|romantisch|zärtlich|innig/],
  ['motivating', /motivat|inspiring|powerful|motivierend|kraftvoll|inspirierend/],
];

const TRAIT_LABELS = {
  deep: 'deep', bright: 'bright', rough: 'slightly raspy', soft: 'soft', whisper: 'quiet and close',
  warm: 'warm', fast: 'quick', slow: 'relaxed', casual: 'casual', dramatic: 'dramatic',
  narrator: 'storytelling', professional: 'clear', playful: 'playful', mysterious: 'dark and mysterious',
  romantic: 'tender', motivating: 'powerful',
};

const TRAIT_NAME = {
  deep: 'Deep', bright: 'Bright', rough: 'Raspy', soft: 'Soft', whisper: 'Whispered', warm: 'Warm',
  fast: 'Energetic', slow: 'Calm', casual: 'Casual', dramatic: 'Dramatic', narrator: 'Story',
  professional: 'Clear', playful: 'Playful', mysterious: 'Mysterious', romantic: 'Tender', motivating: 'Powerful',
};

function parseAge(text) {
  const num = text.match(/\b(\d{1,2})\s*(?:-|\s)?(?:year|years|yr|yo|y\/o|jahre|jährig|jährige[rn]?)?\b/);
  if (num) {
    const n = Number(num[1]);
    if (n >= 5 && n <= 95) return n;
  }
  const decades = { twenties: 24, thirties: 34, forties: 44, fifties: 54, sixties: 64, seventies: 74, eighties: 82 };
  const decade = text.match(/\b(twenties|thirties|forties|fifties|sixties|seventies|eighties)\b/);
  if (decade) return decades[decade[1]];
  if (/\b(toddler|child|kid|kleinkind|kind)\b/.test(text)) return 8;
  if (/\b(teen|teens|teenager|teenage|jugendlich)\b/.test(text)) return 16;
  if (/\b(elder|elderly|senior|aged|grandpa|grandma|grandfather|grandmother|old|opa|oma|greis|rentner)\b/.test(text)) return 72;
  if (/(^|[^a-zäöüß])(alt|älter|ältere|älterer|alte|alter|altes)([^a-zäöüß]|$)/.test(text)) return 72;
  if (/\b(middle[- ]aged|mature)\b/.test(text) || /mittelalt/.test(text)) return 48;
  if (/\b(young|twenties)\b/.test(text) || /(^|[^a-zäöüß])jung(e|er|es|en)?([^a-zäöüß]|$)/.test(text)) return 24;
  return null;
}

function ageLabelFor(age) {
  if (age == null) return null;
  if (age <= 12) return 'child';
  if (age <= 19) return 'teen';
  if (age <= 30) return 'young adult';
  if (age <= 44) return 'adult';
  if (age <= 64) return 'middle-aged';
  return 'elderly';
}

function preferredSpeakers(locale, gender) {
  const pool = ENGINE_VOICES.filter((v) => v.locale === locale && (!gender || v.gender === gender));
  const ordered = [];
  const seen = new Set();
  for (const p of PERSONAS) {
    if (gender && p.gender !== gender) continue;
    if (p.locale !== locale) continue;
    if (!seen.has(p.engineVoice) && pool.some((v) => v.id === p.engineVoice)) {
      seen.add(p.engineVoice);
      ordered.push(ENGINE_MAP.get(p.engineVoice));
    }
  }
  for (const v of pool) {
    if (!seen.has(v.id)) {
      seen.add(v.id);
      ordered.push(v);
    }
  }
  return ordered;
}

export function designVoices({ description, lang, locale }) {
  const raw = String(description || '').trim();
  const text = raw.toLowerCase();

  // Gender
  let gender = null;
  if (/\b(female|woman|women|feminine|girl|lady|dame)\b/.test(text) || /\b(she|her|hers)\b/.test(text) || /(^|[^a-zäöüß])(frau|frauen|frauenstimme|weiblich|weibliche|weiblicher|weibliches|mädchen|mädchenstimme)([^a-zäöüß]|$)/.test(text)) gender = 'Female';
  if (/\b(male|man|men|masculine|boy|guy|herr)\b/.test(text) || /\b(he|his|him)\b/.test(text) || /(^|[^a-zäöüß])(mann|männer|männerstimme|männlich|männliche|männlicher|männliches|junge|jungen|kerl)([^a-zäöüß]|$)/.test(text)) {
    if (gender !== 'Female') gender = 'Male';
  }

  // Accent / language
  let notes = [];
  let targetLocale = null;
  let accentNote = null;
  for (const [rx, loc, note] of ACCENT_WORDS) {
    if (rx.test(text)) {
      targetLocale = loc;
      if (note) accentNote = note;
      break;
    }
  }
  let targetLang = targetLocale ? baseLang(targetLocale) : null;
  if (!targetLocale) {
    for (const [code, rx] of LANGUAGE_WORDS) {
      if (rx.test(text)) {
        targetLang = code;
        const l = LANGUAGES.find((x) => x.code === code);
        targetLocale = l?.accents[0]?.locale || null;
        break;
      }
    }
  }
  if (!targetLocale) {
    if (isLocale(locale)) targetLocale = locale;
    else if (lang) targetLocale = LANGUAGES.find((l) => l.code === lang)?.accents[0]?.locale || null;
    else targetLocale = 'de-DE';
  }
  targetLang = baseLang(targetLocale);
  const accent = ACCENT_INDEX.get(targetLocale);
  if (accentNote) notes.push(accentNote);

  // Age + traits
  const ageNum = parseAge(text);
  const ageLabel = ageLabelFor(ageNum);
  const traits = [];
  for (const [name, rx] of TRAIT_WORDS) {
    if (rx.test(text)) traits.push(name);
  }
  const has = (t) => traits.includes(t);

  // Prosody
  const genderKnown = gender !== null;
  let rate = 0;
  let pitch = 0;
  let volume = 0;
  if (gender === 'Male') pitch -= 3;
  else if (gender === 'Female') pitch += 2;
  if (ageNum != null) {
    if (ageNum <= 12) { rate += 5; pitch += 8; }
    else if (ageNum < 20) { rate += 3; pitch += 4; }
    else if (ageNum <= 30) rate += 1;
    else if (ageNum >= 65) { rate -= 12; pitch -= 5; volume -= 3; }
    else if (ageNum >= 45) { rate -= 4; pitch -= 4; }
  }
  if (has('deep')) { pitch -= 10; rate -= 3; }
  if (has('bright')) { pitch += 8; rate += 2; }
  if (has('rough')) { pitch -= 4; rate -= 2; }
  if (has('soft')) { rate -= 5; pitch += 1; volume -= 6; }
  if (has('whisper')) { rate -= 8; volume -= 30; }
  if (has('fast')) { rate += 10; volume += 4; }
  if (has('slow')) rate -= 10;
  if (has('casual')) rate += 2;
  if (has('dramatic')) { rate -= 8; volume += 6; pitch -= 2; }
  if (has('playful')) { rate += 6; pitch += 5; }
  if (has('mysterious')) { rate -= 8; pitch -= 6; volume -= 6; }
  if (has('romantic')) { rate -= 8; pitch -= 2; volume -= 4; }
  if (has('motivating')) { rate += 4; volume += 8; pitch -= 1; }
  const baseProsody = {
    rate: clamp(rate, -25, 25),
    pitch: clamp(pitch, -25, 25),
    volume: clamp(volume, -50, 20),
  };

  // Real speakers for this locale + gender.
  let pool = preferredSpeakers(targetLocale, gender);
  if (!pool.length && gender) pool = preferredSpeakers(targetLocale, gender === 'Male' ? 'Female' : 'Male');
  if (!pool.length) pool = preferredSpeakers('en-US', gender);
  if (!pool.length) pool = preferredSpeakers('en-US', null);
  const distinct = pool.slice(0, 3);

  if (!genderKnown) notes.push('No gender was found in the description. Kinovoice matched real speakers of both genders.');
  if (ageNum != null && ageNum <= 12 && targetLocale !== 'en-US') {
    notes.push(`Edge TTS has no child voice for ${accent?.label || targetLocale}. An adult speaker is used with a higher pitch preset.`);
  }
  if (has('rough')) notes.push('Edge TTS cannot add real raspiness or breath texture. Kinovoice lowered pitch and pace to suggest it.');
  if (has('whisper')) notes.push('Edge TTS cannot really whisper. Kinovoice lowered loudness and pace to get close.');
  if (has('soft')) notes.push('Edge TTS has no breathiness control. Kinovoice made the delivery softer and quieter.');
  if (traits.length === 0 && ageNum == null && !genderKnown) {
    notes.push('Few style words were found. Kinovoice used a neutral delivery on real speakers.');
  }

  const langWord = LANGUAGES.find((l) => l.code === targetLang)?.enLabel || 'Neutral';
  const genderWord = gender ? gender : 'Voice';
  const ageWord = ageLabel === 'child' ? 'Little' : ageLabel === 'teen' ? 'Teen' : ageLabel === 'young adult' ? 'Young' : ageLabel === 'elderly' ? 'Elder' : ageLabel === 'middle-aged' ? 'Mature' : '';
  const toneWord = TRAIT_NAME[traits.find((t) => TRAIT_NAME[t])] || '';
  const nameBase = [ageWord, toneWord, langWord, genderWord].filter(Boolean).join(' ').replace(/\s+/g, ' ');

  const variants = [
    { label: 'Closest match', delta: { rate: 0, pitch: 0, volume: 0 } },
    { label: 'Deeper & slower', delta: { rate: -5, pitch: -5, volume: 0 } },
    { label: 'Brighter & faster', delta: { rate: 5, pitch: 5, volume: 2 } },
  ];

  const ageText = ageNum != null ? `${ageNum}-year-old ` : '';
  const accentText = accent ? `${accent.label.replace(/\s*\(.*\)\s*/, '')} ` : '';
  const traitText = traits.map((t) => TRAIT_LABELS[t]).join(', ');
  const sharedNote = distinct.length < 3
    ? `${accent?.label || targetLocale} has only ${distinct.length} matching real ${distinct.length === 1 ? 'speaker' : 'speakers'} in Edge TTS, so the other previews use the same speaker with a different delivery.`
    : null;
  if (sharedNote) notes.push(sharedNote);

  const candidates = variants.map((variant, i) => {
    const ev = distinct[i % distinct.length];
    const prosody = {
      rate: clamp(baseProsody.rate + variant.delta.rate, -30, 30),
      pitch: clamp(baseProsody.pitch + variant.delta.pitch, -30, 30),
      volume: clamp(baseProsody.volume + variant.delta.volume, -50, 25),
    };
    const descParts = [];
    descParts.push(`A${ageText ? ` ${ageText.trim()}` : ''} ${langWord}${gender ? ` ${gender.toLowerCase()}` : ''} voice with a ${accentText}accent.`);
    if (traitText) descParts.push(`Delivery: ${traitText}.`);
    descParts.push(`Preview ${i + 1} of ${variants.length}: ${variant.label.toLowerCase()}, using the real Microsoft voice ${ev.name} (${ev.locale}).`);
    return {
      id: `design-${i + 1}`,
      name: `${nameBase} ${i + 1}`,
      label: variant.label,
      engineVoice: ev.id,
      speaker: speakerOf(ev),
      locale: ev.locale,
      accentLabel: localeLabel(ev.locale),
      language: targetLang,
      languageLabel: accent?.langLabel || targetLang,
      description: descParts.join(' '),
      prosody,
    };
  });

  return {
    parsed: {
      gender,
      age: ageNum,
      ageLabel,
      language: targetLang,
      languageLabel: accent?.langLabel || targetLang,
      locale: targetLocale,
      accentLabel: localeLabel(targetLocale),
      traits,
      traitLabels: traits.map((t) => TRAIT_LABELS[t]),
      prosody: baseProsody,
    },
    notes,
    candidates,
  };
}
