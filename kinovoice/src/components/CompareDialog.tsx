import { useEffect, useRef, useState } from 'react';
import { GitCompareArrows, Loader2, Play, Square, X } from 'lucide-react';
import type { Voice } from '../lib/types';
import { previewSpeech } from '../lib/api';
import { VoiceAvatar } from './VoiceAvatar';
import { genderColor, genderLabel } from '../lib/format';

type Props = {
  ids: string[];
  voices: Voice[];
  locale: string;
  localeLabel: string;
  sampleText: string;
  onClose: () => void;
  onUse: (id: string) => void;
  onRemove: (id: string) => void;
};

const MAX_TEXT = 400;

export function CompareDialog({ ids, voices, locale, localeLabel, sampleText, onClose, onUse, onRemove }: Props) {
  const [text, setText] = useState(sampleText);
  const [playing, setPlaying] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cache = useRef<Map<string, string>>(new Map());
  const token = useRef(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      token.current += 1;
      audioRef.current?.pause();
      audioRef.current = null;
      for (const url of cache.current.values()) URL.revokeObjectURL(url);
      cache.current.clear();
    };
  }, [onClose]);

  const stop = () => {
    token.current += 1;
    audioRef.current?.pause();
    audioRef.current = null;
    setPlaying(null);
    setBusy(null);
  };

  const play = async (voice: Voice) => {
    if (playing === voice.id) {
      stop();
      return;
    }
    stop();
    const myToken = token.current;
    const spoken = text.trim() || sampleText;
    const key = `${voice.id}|${locale}|${spoken}`;
    setBusy(voice.id);
    setError(null);
    try {
      let url = cache.current.get(key);
      if (!url) {
        const blob = await previewSpeech({ voice: voice.id, accent: locale, text: spoken });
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
          setError('The audio could not be played.');
        }
      };
      setBusy(null);
      setPlaying(voice.id);
      await audio.play();
    } catch (err) {
      if (myToken === token.current) {
        setBusy(null);
        setPlaying(null);
        setError(err instanceof Error ? err.message : 'Preview failed.');
      }
    }
  };

  const picked = ids.map((id) => voices.find((v) => v.id === id)).filter((v): v is Voice => Boolean(v));

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Compare voices"
        onClick={(e) => e.stopPropagation()}
        className="animate-pop flex max-h-[92vh] w-full max-w-3xl flex-col rounded-t-3xl border border-line bg-panel shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold text-white">
              <GitCompareArrows className="h-4.5 w-4.5 text-lime" />
              Compare voices
            </h2>
            <p className="mt-0.5 text-xs text-mut">
              Same text, same accent ({localeLabel}). Only the voice and its delivery preset change.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-ink2 text-mut transition hover:border-line2 hover:text-white"
            aria-label="Close comparison"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5">
          <div className="rounded-2xl border border-line bg-ink2/70 p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <label htmlFor="compare-text" className="text-xs text-mut">
                Test text for all voices
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setText(sampleText)}
                  className="text-[11px] text-mut2 underline-offset-2 transition hover:text-lime hover:underline"
                >
                  Use sample
                </button>
                <span className="text-[11px] tabular-nums text-mut2">
                  {text.length}/{MAX_TEXT}
                </span>
              </div>
            </div>
            <textarea
              id="compare-text"
              value={text}
              onChange={(e) => setText(e.target.value.slice(0, MAX_TEXT))}
              rows={2}
              className="w-full resize-y rounded-xl border border-line bg-panel px-3 py-2 text-sm leading-relaxed text-white outline-none transition placeholder:text-mut2 focus:border-lime/60"
              placeholder={sampleText}
            />
          </div>

          {error && (
            <div className="mt-3 rounded-xl border border-pink/30 bg-pink/10 px-3.5 py-2.5 text-sm text-pink" role="alert">
              {error}
            </div>
          )}

          <div className="mt-3 space-y-2.5">
            {picked.map((v) => {
              const isPlaying = playing === v.id;
              const isLoading = busy === v.id;
              return (
                <div key={v.id} className="rounded-2xl border border-line bg-panel2/70 p-3.5">
                  <div className="flex items-start gap-3">
                    <VoiceAvatar name={v.name} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="font-grotesk text-sm font-semibold text-white">{v.name}</span>
                        <span className={`text-[11px] ${genderColor(v.gender)}`}>{genderLabel(v.gender)}</span>
                        <span className="text-[11px] text-mut2">· {v.age}</span>
                      </div>
                      <div className="mt-0.5 truncate text-[11px] text-mut">
                        Real speaker: <span className="text-white">{v.speaker.name}</span> · {v.accentLabel}
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-mut">{v.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemove(v.id)}
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-mut2 transition hover:bg-panel3 hover:text-white"
                      aria-label={`Remove ${v.name} from comparison`}
                      title="Remove from comparison"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => play(v)}
                      className={`inline-flex h-9 items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition ${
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
                      {isLoading ? 'Generating…' : isPlaying ? 'Stop' : 'Play'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onUse(v.id)}
                      className="inline-flex h-9 items-center rounded-xl border border-line bg-ink2 px-3.5 text-xs font-medium text-white transition hover:border-lime/50 hover:text-lime"
                    >
                      Use this voice
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-mut2">
            Every voice is rendered by its own real Edge speaker for {localeLabel} and its own speed, pitch and loudness
            preset. Voices that share a speaker still differ in delivery.
          </p>
        </div>
      </div>
    </div>
  );
}
