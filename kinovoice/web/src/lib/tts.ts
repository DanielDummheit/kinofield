export type SynthParams = {
  engineVoice: string;
  rate: number;
  pitch: number;
  volume: number;
  pauseMs: number;
  text: string;
};

// The Edge read-aloud service only answers requests that look like the Edge
// browser, and a web page cannot set that browser signature. A small
// Cloudflare Worker on Freebuff Sites relays the audio as MP3 (24 kHz, 48 kbps,
// mono) — the exact format of the server edition. Set VITE_KV_API_BASE to use a
// relay with another origin.
const API_BASE = String(import.meta.env.VITE_KV_API_BASE || '').replace(/\/+$/, '');

export async function requestSpeech(params: SynthParams): Promise<Blob> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
  } catch {
    throw new Error('The voice service did not answer. Check your internet connection and try again.');
  }
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data && typeof data.error === 'string') message = data.error;
    } catch {
      /* not json */
    }
    throw new Error(message);
  }
  return await res.blob();
}
