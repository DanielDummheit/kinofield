export type Aspect = '16:9' | '9:16' | '1:1' | '4:3';
export type Resolution = '720p' | '1080p';
export type Mode = 'video' | 'image';
export type GenStatus = 'queued' | 'processing' | 'done' | 'error';

export interface Option {
  id: string;
  name: string;
  hint: string;
  prompt?: string;
}

export interface ModelDef extends Option {
  tagline: string;
  badge?: string;
  ai: boolean;
  promptSuffix: string;
}

export interface EffectDef {
  id: string;
  name: string;
  category: string;
  prompt: string;
  camera: string;
  film: string;
  palette: string;
  lighting: string;
  model: string;
  aspect: Aspect;
  likes: string;
  hasPreview: boolean;
  preview: string | null;
  poster: string | null;
}

export interface CommunityItem {
  id: string;
  title: string;
  author: string;
  effect: string;
  views: string;
  likes: string;
  video: string;
  poster: string;
  aspect: Aspect;
}

export interface Meta {
  models: ModelDef[];
  cameras: Option[];
  films: Option[];
  palettes: Option[];
  lighting: Option[];
  effects: EffectDef[];
  community: CommunityItem[];
  categories: string[];
  aspects: Aspect[];
  resolutions: Resolution[];
  durations: number[];
}

export interface Generation {
  id: string;
  createdAt: number;
  prompt: string;
  mode: Mode;
  model: string;
  aspect: Aspect;
  resolution: Resolution;
  duration: number;
  camera: string;
  film: string;
  palette: string;
  lighting: string;
  sound: boolean;
  seed: number;
  source: 'text' | 'image';
  refName?: string | null;
  status: GenStatus;
  progress: number;
  stage: string;
  engine?: 'ai' | 'local' | 'reference';
  provider?: string;
  videoUrl?: string;
  imageUrl?: string;
  posterUrl?: string;
  width?: number;
  height?: number;
  cameraUsed?: string;
  filmUsed?: string;
  renderMs?: number;
  error?: string;
}

export interface ReusePayload {
  prompt: string;
  mode: Mode;
  model: string;
  aspect: Aspect;
  resolution: Resolution;
  duration: number;
  camera: string;
  film: string;
  palette: string;
  lighting: string;
  sound: boolean;
}
