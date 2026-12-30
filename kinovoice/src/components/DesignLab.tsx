import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Info, Loader2, Play, Sparkles, Square, Wand2 } from 'lucide-react';
import type { CustomVoice, DesignResult, Meta } from '../lib/types';
import { designVoice, previewSpeech } from '../lib/api';
import { VoiceAvatar } from './VoiceAvatar';
import { signed } from '../lib/format';

type Props = {
  meta: Meta;
  lang: string;
  locale: string;
  onLangChange: (code: string) => void;
  onLocaleChange: (locale: string) => void;
  onUse: (candidate: CustomVoice) => void;
};

const EXAMPLES = [
  {
    label: 'Your example (German male)',
    text: 'A 24-year-old German male with a naturally deep, slightly raspy voice. He speaks casually with a subtle Berlin accent. His delivery is relaxed, realistic, warm and conversational. He uses natural pauses and authentic emotional variation.',
  },
  {
    label: 'British documentary',
    text: 'A warm British woman in her forties. Calm, precise and elegant, like a documentary narrator. Clear articulation and a measured pace.',
  },
  {
    label: 'TikTok energy',
    text: 'A fast, playful American male for TikTok videos. Young, bright, expressive and full of energy.',
  },
  {
    label: 'Deutsch: sanfte Stimme',
    text: 'Eine sanfte deutsche Frauenstimme, jung und warm. Sie spricht langsam, freundlich und beruhigend, mit natürlichen Pausen.',
  },
];

const MAX_DESCRIPTION = 600;
const MAX_TEST = 400;

export function DesignLab({ meta, lang, locale, onLangChange, onLocaleChange, onUse }: Props) {
  const [description, setDescription] = useState('');
  const [testText, setTestText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DesignResult | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [previewBusy, setPreviewBusy] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cache = useRef<Map<string, string>>(new Map());
  const token = useRef(0);
  const resultRef = useRef<HTMLDivElement | null>(null);

  const langObj = meta.languages.find((l) => l.code === lang);
  const sampleText = meta.samples[lang] || meta.samples.en;

  useEffect(() => {
    return () => {
      token.current += 1;
      audioRef.current?.pause();
      audioRef.current = null;
      for (const url of cache.current.values()) URL.revokeObjectURL(url);
      cache.current.clear();
    };
  }, []);

  const stop = () => {
    token.current += 1;
    audioRef.current?.pause();
    audioRef.current = null;
    setPlaying(null);
    setPreviewBusy(null);
  };

  const handleDesign = async () => {
    const desc = description.trim();
    if (!desc) {
      setError('Describe the voice you want first.');
      return;
    }
    stop();
    setError(null);
    setBusy(true);
    try {
      const res = await designVoice({ description: desc, lang, locale });
      setResult(res);
      window.setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 120);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Voice design failed.');
    } finally {
      setBusy(false);
    }
  };

  const playCandidate = async (c: CustomVoice) => {
    if (playing === c.id) {
      stop();
      return;
    }
    stop();
    const myToken = token.current;
    const spoken = testText.trim() || sampleText;
    const key = `${c.engineVoice}|${c.prosody.rate}|${c.prosody.pitch}|${c.prosody.volume}|${spoken}`;
    setPreviewBusy(c.id);
    setError(null);
    try {
      let url = cache.current.get(key);
      if (!url) {
        const blob = await previewSpeech({
          spec: {
            engineVoice: c.engineVoice,
            rate: c.prosody.rate,
            pitch: c.prosody.pitch,
            volume: c.prosody.volume,
            name: c.name,
          },
          text: spoken,
        });
        if (myToken !== token.current) return;
        url = URL.createObjectURL(blob);
        cache.current.set(key, url);
      }
      if (myToken !== token.current) return;
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => {
        if (myToken === token.current) {
          setPlaying(null);
          audioRef.current = null;
        }
      };
      audio.onerror = () => {
        if (myToken === token.current) {
          setPlaying(null);
          setError('The preview could not be played.');
        }
      };
      setPreviewBusy(null);
      setPlaying(c.id);
      await audio.play();
    } catch (err) {
      if (myToken === token.current) {
        setPreviewBusy(null);
        setPlaying(null);
        setError(err instanceof Error ? err.message : 'Preview failed.');
      }
    }
  };

  return (
    <div className="animate-fadeup">
      <div className="mb-6 flex flex-col gap-3">
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-line bg-panel px-3 py-1 text-xs text-mut">
          <Wand2 className="h-3.5 w-3.5 text-lime" />
          Voice Design · matches real speakers, no cloning
        </span>
        <h1 className="font-display text-[32px] font-extrabold leading-[1.05] tracking-tight text-white sm:text-4xl">
          Describe a voice.
          <br className="hidden sm:block" /> Meet <span className="text-lime">three matches</span>.
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-mut sm:text-base">
          Write how the voice should sound and Kinovoice finds real neural speakers that fit. It sets pitch, speed and
          loudness for you. It cannot clone a voice or invent a new human identity, and it tells you where the free
          engine has a limit.
        </p>
      </div>

      <div className="rounded-3xl border border-line bg-panel/90 p-4 shadow-[0_24px_60px_-32px_rgba(0,0,0,0.9)] sm:p-6">
        <div className="flex flex-wrap gap-1.5">
          {EXAMPLES.map((ex) => (
            <button
              key={ex.label}
              type="button"
              onClick={() => {
                setDescription(ex.text);
                setError(null);
              }}
              className="rounded-full border border-line bg-ink2 px-3 py-1.5 text-xs text-mut transition hover:border-lime/50 hover:text-lime"
            >
              {ex.label}
            </button>
          ))}
        </div>

        <div className="relative mt-4">
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value.slice(0, MAX_DESCRIPTION))}
            rows={5}
            placeholder="Example: A 24-year-old German male with a naturally deep, slightly raspy voice. He speaks casually with a subtle Berlin accent. His delivery is relaxed, realistic, warm and conversational."
            className="w-full resize-y rounded-2xl border border-line bg-ink2 p-4 text-[15px] leading-relaxed text-white outline-none transition placeholder:text-mut2 focus:border-lime/60 focus:ring-2 focus:ring-lime/15"
            aria-label="Voice description"
          />
          <div className="pointer-events-none absolute bottom-3 right-4 rounded-md bg-ink2/90 px-1.5 py-0.5 text-[11px] tabular-nums text-mut2">
            {description.length}/{MAX_DESCRIPTION}
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="block min-w-0">
            <span className="mb-2 block text-xs text-mut">Language (used if the description names none)</span>
            <select
              value={lang}
              onChange={(e) => onLangChange(e.target.value)}
              className="w-full rounded-xl border border-line bg-ink2 px-3 py-2.5 text-sm text-white outline-none focus:border-lime/60"
            >
              {meta.languages.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block min-w-0">
            <span className="mb-2 block text-xs text-mut">Accent (used if the description names none)</span>
            <select
              value={locale}
              onChange={(e) => onLocaleChange(e.target.value)}
              className="w-full rounded-xl border border-line bg-ink2 px-3 py-2.5 text-sm text-white outline-none focus:border-lime/60"
            >
              {(langObj?.accents || []).map((a) => (
                <option key={a.locale} value={a.locale}>
                  {a.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="mt-3 block min-w-0">
          <span className="mb-2 flex items-center justify-between gap-2 text-xs text-mut">
            <span>Test text for the previews (optional)</span>
            <span className="tabular-nums text-mut2">
              {testText.length}/{MAX_TEST}
            </span>
          </span>
          <input
            value={testText}
            onChange={(e) => setTestText(e.target.value.slice(0, MAX_TEST))}
            placeholder={`Empty = sample: ${sampleText}`}
            className="w-full rounded-xl border border-line bg-ink2 px-3.5 py-2.5 text-sm text-white outline-none transition placeholder:text-mut2 focus:border-lime/60"
          />
        </label>

        {error && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-pink/30 bg-pink/10 px-3.5 py-2.5 text-sm text-pink" role="alert">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="flex-1">{error}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleDesign}
          disabled={busy || !description.trim()}
          className="mt-5 inline-flex w-full items-center justify-center gap-2.5 rounded-2xl bg-lime px-5 py-3.5 font-display text-base font-bold text-ink transition hover:bg-lime2 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto sm:px-8"
        >
          {busy ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              Matching real voices…
            </>
          ) : (
            <>
              <Sparkles className="h-5 w-5" />
              Design voice previews
            </>
          )}
        </button>
        <p className="mt-3 text-[11px] leading-relaxed text-mut2">
          Kinovoice reads your description for gender, age, language, accent, pitch, pace and mood. It then picks real
          Edge speakers and a fitting delivery preset. The audio is created fresh for every preview.
        </p>
      </div>

      {result && (
        <div ref={resultRef} className="mt-6 space-y-4">
          <div className="rounded-3xl border border-line bg-panel/80 p-4 sm:p-5">
            <h2 className="font-grotesk text-sm font-semibold text-white">What Kinovoice understood</h2>
            <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
              <span className="rounded-lg border border-line bg-ink2 px-2 py-1 text-mut">
                Gender: <span className="text-white">{result.parsed.gender || 'not specified'}</span>
              </span>
              <span className="rounded-lg border border-line bg-ink2 px-2 py-1 text-mut">
                Age:{' '}
                <span className="text-white">
                  {result.parsed.age != null ? `${result.parsed.age} (${result.parsed.ageLabel})` : 'not specified'}
                </span>
              </span>
              <span className="rounded-lg border border-line bg-ink2 px-2 py-1 text-mut">
                Language: <span className="text-white">{result.parsed.languageLabel}</span>
              </span>
              <span className="rounded-lg border border-line bg-ink2 px-2 py-1 text-mut">
                Accent: <span className="text-white">{result.parsed.accentLabel}</span>
              </span>
              <span className="rounded-lg border border-line bg-ink2 px-2 py-1 text-mut">
                Delivery:{' '}
                <span className="text-white">
                  {result.parsed.traitLabels.length ? result.parsed.traitLabels.join(', ') : 'neutral'}
                </span>
              </span>
              <span className="rounded-lg border border-lime/25 bg-lime/10 px-2 py-1 text-lime">
                Preset: Speed {signed(result.parsed.prosody.rate, '%')} · Pitch {signed(result.parsed.prosody.pitch, ' Hz')} ·
                Loudness {signed(result.parsed.prosody.volume, '%')}
              </span>
            </div>

            {result.notes.length > 0 && (
              <div className="mt-4 rounded-2xl border border-amber-400/25 bg-amber-400/[0.06] p-3.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-200">
                  <Info className="h-3.5 w-3.5" />
                  Engine limits for this description
                </div>
                <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-amber-100/80">
                  {result.notes.map((note) => (
                    <li key={note} className="flex gap-2">
                      <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-amber-200/70" />
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            {result.candidates.map((c) => {
              const isPlaying = playing === c.id;
              const isLoading = previewBusy === c.id;
              return (
                <div key={c.id} className="flex min-w-0 flex-col gap-3 rounded-2xl border border-line bg-panel/90 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full border border-lime/25 bg-lime/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-lime">
                      {c.label || 'Match'}
                    </span>
                    <span className="text-[10px] text-mut2">Preview {c.id.replace('design-', '')} / 3</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <VoiceAvatar name={c.name} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="font-grotesk text-sm font-semibold text-white">{c.name}</div>
                      <div className="mt-0.5 text-[11px] text-mut">{c.accentLabel}</div>
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-mut">{c.description}</p>
                  <div className="rounded-lg border border-line/70 bg-ink2/60 px-2.5 py-2 text-[11px] text-mut">
                    Real speaker: <span className="text-white">{c.speaker.name}</span>
                    <span className="text-mut2"> ({c.speaker.locale})</span>
                  </div>
                  <div className="flex flex-wrap gap-1 text-[10px] text-mut">
                    <span className="rounded-md bg-panel3 px-1.5 py-0.5">Speed {signed(c.prosody.rate, '%')}</span>
                    <span className="rounded-md bg-panel3 px-1.5 py-0.5">Pitch {signed(c.prosody.pitch, ' Hz')}</span>
                    <span className="rounded-md bg-panel3 px-1.5 py-0.5">Loudness {signed(c.prosody.volume, '%')}</span>
                  </div>
                  <div className="mt-auto flex flex-col gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => playCandidate(c)}
                      className={`inline-flex h-9 w-full items-center justify-center gap-2 rounded-xl border text-xs font-semibold transition ${
                        isPlaying
                          ? 'border-lime bg-lime text-ink'
                          : 'border-lime/40 bg-lime/10 text-lime hover:bg-lime hover:text-ink'
                      }`}
                    >
                      {isLoading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : isPlaying ? (
                        <Square className="h-3.5 w-3.5" />
                      ) : (
                        <Play className="h-3.5 w-3.5" />
                      )}
                      {isLoading ? 'Generating…' : isPlaying ? 'Stop' : 'Play preview'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onUse(c)}
                      className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-panel3 text-xs font-semibold text-white transition hover:bg-lime hover:text-ink"
                    >
                      Use in Studio
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
