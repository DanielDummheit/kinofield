import {
  EMOTION_MAP,
  EMOTIONS,
  ENGINE_MAP,
  LANGUAGES_PUBLIC,
  LIMITS,
  PERSONA_MAP,
  PERSONAS,
  SAMPLES,
  baseLang,
  composeProsody,
  designVoices,
  isLocale,
  listVoices,
  localeLabel,
  parseSettings,
  resolveVoice,
} from './catalog';
import type { Clip, CustomSpec, DesignResult, Meta, Settings, Voice } from './types';
import { loadClips, removeClipRecord, saveClip } from './store';
import { requestSpeech } from './tts';

const MAX_TEXT = 5000;

const META: Meta = {
  name: 'kinovoice',
  voices: PERSONAS.length,
  engineVoices: LIMITS.engineVoices,
  languages: LANGUAGES_PUBLIC,
  emotions: EMOTIONS,
  samples: SAMPLES,
  limits: LIMITS,
  defaults: { voice: 'young-natural-female', lang: 'de', locale: 'de-DE' },
  sliderLimits: {
    rate: [-40, 40],
    pitch: [-25, 25],
    volume: [-30, 30],
    pauses: [0, 100],
    intensity: [0, 100],
  },
} as unknown as Meta;

export async function getMeta(): Promise<Meta> {
  return META;
}

export async function getVoices(locale?: string): Promise<Voice[]> {
  return listVoices(locale) as Voice[];
}

export async function getHistory(): Promise<Clip[]> {
  return loadClips();
}

export async function deleteClip(id: string): Promise<void> {
  await removeClipRecord(id);
}

export type GenerateInput = Partial<Settings> & {
  text: string;
  voice?: string;
  accent?: string;
  spec?: CustomSpec;
};

export type PreviewInput = {
  voice?: string;
  accent?: string;
  spec?: CustomSpec;
  text?: string;
};

function cleanName(value: unknown): string {
  return String(value ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
}

function sampleForLocale(locale: string): string {
  return (SAMPLES as Record<string, string>)[baseLang(locale)] || SAMPLES.en;
}

function randomHex(bytes: number): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

type Target = {
  persona: { gender?: string } | null;
  engineVoice: { id: string; name: string; locale: string; localeName: string; gender: string };
  base: { rate: number; pitch: number; volume: number };
  voiceId: string;
  voiceName: string;
};

// Same resolution rules as the server edition (server/index.mjs /api/tts).
function resolveTarget(b: { voice?: string; accent?: string; spec?: CustomSpec }): Target {
  if (b.spec && typeof b.spec === 'object' && b.spec.engineVoice) {
    const ev = ENGINE_MAP.get(String(b.spec.engineVoice));
    if (!ev) throw new Error('Unknown engine voice.');
    const base = {
      rate: Math.min(30, Math.max(-30, Math.round(Number(b.spec.rate) || 0))),
      pitch: Math.min(30, Math.max(-30, Math.round(Number(b.spec.pitch) || 0))),
      volume: Math.min(25, Math.max(-50, Math.round(Number(b.spec.volume) || 0))),
    };
    return {
      persona: null,
      engineVoice: ev,
      base,
      voiceId: 'custom',
      voiceName: cleanName(b.spec.name) || 'Custom Voice',
    };
  }
  const persona = PERSONA_MAP.get(String(b.voice ?? ''));
  if (!persona) throw new Error('Pick a voice first.');
  const loc = isLocale(b.accent) ? String(b.accent) : persona.locale;
  const engineVoice = resolveVoice(persona, loc);
  return {
    persona,
    engineVoice,
    base: persona.prosody,
    voiceId: persona.id,
    voiceName: persona.name,
  };
}

export async function generateSpeech(input: GenerateInput): Promise<Clip> {
  const settings = parseSettings(input as Record<string, unknown>) as Settings;
  const emotion = (EMOTION_MAP.get(settings.emotion) || EMOTION_MAP.get('neutral') || { id: 'neutral', label: 'Neutral' }) as {
    id: string;
    label: string;
  };
  const target = resolveTarget(input);
  const prosody = composeProsody(target.base, settings);
  const text = String(input.text ?? '').trim();
  if (!text) throw new Error('Write some text first.');
  if (text.length > MAX_TEXT) throw new Error(`Text is too long. Use at most ${MAX_TEXT} characters.`);

  const blob = await requestSpeech({
    engineVoice: target.engineVoice.id,
    rate: prosody.rate,
    pitch: prosody.pitch,
    volume: prosody.volume,
    pauseMs: prosody.pauseMs,
    text,
  });

  const id = Date.now().toString(36) + randomHex(4);
  const clip: Clip = {
    id,
    createdAt: Date.now(),
    text,
    voice: target.voiceId,
    voiceName: target.voiceName,
    engineVoice: target.engineVoice.id,
    speakerName: target.engineVoice.name,
    locale: target.engineVoice.locale,
    localeName: target.engineVoice.localeName,
    accentLabel: localeLabel(target.engineVoice.locale),
    gender: target.persona?.gender || target.engineVoice.gender,
    emotion: emotion.id,
    emotionLabel: emotion.label,
    intensity: settings.intensity,
    rate: prosody.rate,
    pitch: prosody.pitch,
    volume: prosody.volume,
    pauses: settings.pauses,
    pauseMs: prosody.pauseMs,
    bytes: blob.size,
    url: '',
  };
  return saveClip(clip, blob);
}

export async function previewSpeech(input: PreviewInput): Promise<Blob> {
  const target = resolveTarget(input);
  const spoken = String(input.text ?? '').trim();
  const finalText = spoken || sampleForLocale(target.engineVoice.locale);
  return requestSpeech({
    engineVoice: target.engineVoice.id,
    rate: target.base.rate,
    pitch: target.base.pitch,
    volume: target.base.volume,
    pauseMs: 0,
    text: finalText,
  });
}

export async function designVoice(input: {
  description: string;
  lang?: string;
  locale?: string;
}): Promise<DesignResult> {
  const description = String(input.description ?? '').trim();
  if (!description) throw new Error('Describe the voice you want first.');
  if (description.length > 600) throw new Error('Keep the description under 600 characters.');
  return designVoices({ description, lang: input.lang, locale: input.locale }) as DesignResult;
}
