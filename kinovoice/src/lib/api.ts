import type { Clip, CustomSpec, DesignResult, Meta, Settings, Voice } from './types';

async function readError(res: Response): Promise<Error> {
  let msg = `Request failed (${res.status})`;
  try {
    const data = await res.json();
    if (data && typeof data.error === 'string') msg = data.error;
  } catch {
    /* not json */
  }
  return new Error(msg);
}

export async function getMeta(): Promise<Meta> {
  const res = await fetch('/api/meta');
  if (!res.ok) throw await readError(res);
  return (await res.json()) as Meta;
}

export async function getVoices(locale?: string): Promise<Voice[]> {
  const url = locale ? `/api/voices?locale=${encodeURIComponent(locale)}` : '/api/voices';
  const res = await fetch(url);
  if (!res.ok) throw await readError(res);
  const data = (await res.json()) as { voices: Voice[] };
  return data.voices || [];
}

export async function getHistory(): Promise<Clip[]> {
  const res = await fetch('/api/history');
  if (!res.ok) throw await readError(res);
  const data = (await res.json()) as { clips: Clip[] };
  return data.clips || [];
}

export async function deleteClip(id: string): Promise<void> {
  const res = await fetch(`/api/history/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!res.ok) throw await readError(res);
}

export type GenerateInput = Partial<Settings> & {
  text: string;
  voice?: string;
  accent?: string;
  spec?: CustomSpec;
};

export async function generateSpeech(input: GenerateInput): Promise<Clip> {
  const res = await fetch('/api/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw await readError(res);
  return (await res.json()) as Clip;
}

export type PreviewInput = {
  voice?: string;
  accent?: string;
  spec?: CustomSpec;
  text?: string;
};

export async function previewSpeech(input: PreviewInput): Promise<Blob> {
  const res = await fetch('/api/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...input, preview: true }),
  });
  if (!res.ok) throw await readError(res);
  return res.blob();
}

export async function designVoice(input: { description: string; lang?: string; locale?: string }): Promise<DesignResult> {
  const res = await fetch('/api/design', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw await readError(res);
  return (await res.json()) as DesignResult;
}
