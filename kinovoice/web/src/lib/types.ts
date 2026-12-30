export type Category = 'male' | 'female' | 'age' | 'character' | 'creator';

export type Speaker = {
  id: string;
  name: string;
  locale: string;
  localeName: string;
};

export type Voice = {
  id: string;
  name: string;
  category: Category;
  gender: string;
  age: string;
  ageGroup: string;
  description: string;
  tags: string[];
  home: { locale: string; accent: string; speaker: string };
  speaker: Speaker;
  localized: boolean;
  accentLabel: string;
  prosody: { rate: number; pitch: number; volume: number };
  sampleText: string;
};

export type Accent = { locale: string; label: string };

export type Language = {
  code: string;
  label: string;
  enLabel: string;
  accents: Accent[];
  missing: string[];
};

export type Emotion = {
  id: string;
  label: string;
  rate: number;
  pitch: number;
  volume: number;
  pause: number;
};

export type Settings = {
  rate: number;
  pitch: number;
  volume: number;
  pauses: number;
  emotion: string;
  intensity: number;
};

export type Meta = {
  name: string;
  voices: number;
  engineVoices: number;
  languages: Language[];
  emotions: Emotion[];
  samples: Record<string, string>;
  limits: {
    engine: string;
    engineVoices: number;
    nativeEmotions: boolean;
    voiceCloning: boolean;
    note: string;
  };
  defaults: { voice: string; lang: string; locale: string };
  sliderLimits: {
    rate: [number, number];
    pitch: [number, number];
    volume: [number, number];
    pauses: [number, number];
    intensity: [number, number];
  };
};

export type Clip = {
  id: string;
  createdAt: number;
  text: string;
  voice: string;
  voiceName: string;
  engineVoice?: string;
  speakerName?: string;
  locale: string;
  localeName: string;
  accentLabel?: string;
  gender: string;
  emotion?: string;
  emotionLabel?: string;
  intensity?: number;
  rate: number;
  pitch: number;
  volume?: number;
  pauses?: number;
  pauseMs?: number;
  bytes: number;
  url: string;
};

export type CustomSpec = {
  engineVoice: string;
  rate: number;
  pitch: number;
  volume: number;
  name: string;
};

export type CustomVoice = {
  id: string;
  name: string;
  label?: string;
  engineVoice: string;
  speaker: Speaker;
  locale: string;
  accentLabel: string;
  language: string;
  languageLabel: string;
  description: string;
  prosody: { rate: number; pitch: number; volume: number };
};

export type DesignResult = {
  parsed: {
    gender: string | null;
    age: number | null;
    ageLabel: string | null;
    language: string;
    languageLabel: string;
    locale: string;
    accentLabel: string;
    traits: string[];
    traitLabels: string[];
    prosody: { rate: number; pitch: number; volume: number };
  };
  notes: string[];
  candidates: CustomVoice[];
};
