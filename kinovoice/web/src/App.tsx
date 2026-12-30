import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AudioLines, Check, ChevronDown, Clock, Download, History, Info, Library, Loader2, Mic, Play,
  Sparkles, Square, Trash2, Wand2, X,
} from 'lucide-react';
import { Logo } from './components/Logo';
import { VoiceAvatar } from './components/VoiceAvatar';
import { VoiceLibrary } from './components/VoiceLibrary';
import { StyleControls } from './components/StyleControls';
import { DesignLab } from './components/DesignLab';
import { CompareDialog } from './components/CompareDialog';
import { deleteClip, generateSpeech, getHistory, getMeta, getVoices, previewSpeech } from './lib/api';
import type { Clip, CustomVoice, Meta, Settings, Voice } from './lib/types';
import { fileNameFor, formatBytes, genderColor, genderLabel, signed, timeAgo } from './lib/format';

type View = 'studio' | 'voices' | 'design' | 'history';

const VOICE_KEY = 'kinovoice:voice';
const LANG_KEY = 'kinovoice:lang';
const LOCALE_KEY = 'kinovoice:locale';
const SETTINGS_KEY = 'kinovoice:settings';
const CUSTOM_KEY = 'kinovoice:custom';
const FAV_KEY = 'kinovoice:favorites';
const RECENT_KEY = 'kinovoice:recents';
const MAX_TEXT = 5000;

const DEFAULT_SETTINGS: Settings = { rate: 0, pitch: 0, volume: 0, pauses: 0, emotion: 'neutral', intensity: 80 };

const EXAMPLES = [
  {
    label: 'Deutsch',
    text: 'Hallo! Willkommen bei Kinovoice. Schreibe einfach deinen Text und höre ihn sofort als natürliche Sprache. Ohne Abo, ohne Anmeldung und ohne Wasserzeichen.',
  },
  {
    label: 'English',
    text: 'Welcome to Kinovoice. Type any text and hear it in a natural voice. Download the MP3 instantly. No subscription, no sign-up and no watermark.',
  },
];

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function readString(key: string, fallback: string): string {
  try {
    return localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage may be blocked */
  }
}

function clampNum(value: unknown, min: number, max: number, fallback: number): number {
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

function sanitizeSettings(meta: Meta | null, raw: Partial<Settings> | null | undefined): Settings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_SETTINGS };
  const lim = meta?.sliderLimits;
  const emotion = meta && !meta.emotions.some((e) => e.id === raw.emotion) ? 'neutral' : String(raw.emotion ?? 'neutral');
  return {
    rate: clampNum(raw.rate, lim?.rate[0] ?? -40, lim?.rate[1] ?? 40, 0),
    pitch: clampNum(raw.pitch, lim?.pitch[0] ?? -25, lim?.pitch[1] ?? 25, 0),
    volume: clampNum(raw.volume, lim?.volume[0] ?? -30, lim?.volume[1] ?? 30, 0),
    pauses: clampNum(raw.pauses, lim?.pauses[0] ?? 0, lim?.pauses[1] ?? 100, 0),
    emotion,
    intensity: clampNum(raw.intensity, lim?.intensity[0] ?? 0, lim?.intensity[1] ?? 100, 80),
  };
}

function Equalizer({ bars = 5 }: { bars?: number }) {
  return (
    <span className="inline-flex h-4 items-center gap-[3px]" aria-hidden="true">
      {Array.from({ length: bars }).map((_, i) => (
        <span
          key={i}
          className="eq-bar block h-4 w-[3px] rounded-full bg-lime"
          style={{ animationDelay: `${i * 0.11}s` }}
        />
      ))}
    </span>
  );
}

export default function App() {
  const [view, setView] = useState<View>('studio');
  const [meta, setMeta] = useState<Meta | null>(null);
  const [voices, setVoices] = useState<Voice[]>([]);
  const [lang, setLang] = useState(() => readString(LANG_KEY, 'de'));
  const [locale, setLocale] = useState(() => readString(LOCALE_KEY, 'de-DE'));
  const [voiceId, setVoiceId] = useState(() => readString(VOICE_KEY, 'young-natural-female'));
  const [customVoice, setCustomVoice] = useState<CustomVoice | null>(() => {
    const saved = readJson<CustomVoice | null>(CUSTOM_KEY, null);
    return saved && typeof saved === 'object' && saved.engineVoice && saved.prosody ? saved : null;
  });
  const [settings, setSettings] = useState<Settings>(() => sanitizeSettings(null, readJson<Partial<Settings> | null>(SETTINGS_KEY, null)));
  const [clips, setClips] = useState<Clip[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [latest, setLatest] = useState<Clip | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const [previewBusyId, setPreviewBusyId] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<string[]>(() => {
    const saved = readJson<string[]>(FAV_KEY, []);
    return Array.isArray(saved) ? saved.filter((x) => typeof x === 'string') : [];
  });
  const [recents, setRecents] = useState<string[]>(() => {
    const saved = readJson<string[]>(RECENT_KEY, []);
    return Array.isArray(saved) ? saved.filter((x) => typeof x === 'string').slice(0, 12) : [];
  });
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const previewCache = useRef<Map<string, string>>(new Map());
  const previewToken = useRef(0);
  const latestRef = useRef<HTMLDivElement | null>(null);

  const selectedVoice = useMemo(() => voices.find((v) => v.id === voiceId) || null, [voices, voiceId]);
  const langObj = useMemo(() => meta?.languages.find((l) => l.code === lang) || null, [meta, lang]);
  const localeLabel = useMemo(() => {
    if (customVoice) return customVoice.accentLabel;
    const found = meta?.languages.flatMap((l) => l.accents).find((a) => a.locale === locale);
    return found?.label || selectedVoice?.accentLabel || locale;
  }, [meta, locale, selectedVoice, customVoice]);

  // Load meta, history and persisted choices.
  useEffect(() => {
    let alive = true;
    getMeta()
      .then((m) => {
        if (!alive) return;
        setMeta(m);
        const savedCustom = readJson<CustomVoice | null>(CUSTOM_KEY, null);
        const customOk = savedCustom && typeof savedCustom === 'object' && savedCustom.engineVoice && savedCustom.prosody;
        const savedLang = readString(LANG_KEY, customOk ? savedCustom.language : m.defaults.lang);
        const chosenLang = m.languages.find((l) => l.code === savedLang) || m.languages.find((l) => l.code === m.defaults.lang) || m.languages[0];
        const wantedLocale = customOk ? savedCustom.locale : readString(LOCALE_KEY, m.defaults.locale);
        const chosenLocale = chosenLang.accents.find((a) => a.locale === wantedLocale)?.locale || chosenLang.accents[0]?.locale || m.defaults.locale;
        setLang(chosenLang.code);
        setLocale(chosenLocale);
        setSettings((s) => sanitizeSettings(m, s));
      })
      .catch(() => {
        if (alive) setError('Could not load the voice library. Reload the page.');
      });
    getHistory()
      .then((list) => {
        if (alive) setClips(list);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  // Voice list for the selected accent (shows the real speaker per profile).
  useEffect(() => {
    let alive = true;
    getVoices(locale)
      .then((list) => {
        if (!alive) return;
        setVoices(list);
        setVoiceId((prev) => {
          if (list.some((v) => v.id === prev)) return prev;
          return list.find((v) => v.id === 'young-natural-female')?.id || list[0]?.id || '';
        });
      })
      .catch(() => {
        /* the page still renders */
      });
    return () => {
      alive = false;
    };
  }, [locale]);

  useEffect(() => {
    if (!pickerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPickerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pickerOpen]);

  useEffect(() => {
    return () => {
      previewToken.current += 1;
      previewAudioRef.current?.pause();
      for (const url of previewCache.current.values()) URL.revokeObjectURL(url);
      previewCache.current.clear();
    };
  }, []);

  useEffect(() => {
    writeJson(FAV_KEY, favorites);
  }, [favorites]);
  useEffect(() => {
    writeJson(RECENT_KEY, recents);
  }, [recents]);
  useEffect(() => {
    writeJson(SETTINGS_KEY, settings);
  }, [settings]);
  useEffect(() => {
    try {
      localStorage.setItem(LANG_KEY, lang);
      localStorage.setItem(LOCALE_KEY, locale);
    } catch {
      /* ignore */
    }
  }, [lang, locale]);
  useEffect(() => {
    try {
      if (customVoice) localStorage.setItem(CUSTOM_KEY, JSON.stringify(customVoice));
      else localStorage.removeItem(CUSTOM_KEY);
    } catch {
      /* ignore */
    }
  }, [customVoice]);

  const stopPreview = useCallback(() => {
    previewToken.current += 1;
    const a = previewAudioRef.current;
    if (a) {
      a.pause();
      previewAudioRef.current = null;
    }
    setPreviewingId(null);
    setPreviewBusyId(null);
  }, []);

  const handlePreview = useCallback(
    async (voice: Voice) => {
      if (previewingId === voice.id) {
        stopPreview();
        return;
      }
      stopPreview();
      const token = previewToken.current;
      setPreviewBusyId(voice.id);
      try {
        const key = `${voice.id}:${locale}`;
        let url = previewCache.current.get(key);
        if (!url) {
          const blob = await previewSpeech({ voice: voice.id, accent: locale });
          if (token !== previewToken.current) return;
          url = URL.createObjectURL(blob);
          previewCache.current.set(key, url);
        }
        if (token !== previewToken.current) return;
        const audio = new Audio(url);
        previewAudioRef.current = audio;
        audio.onended = () => {
          if (previewToken.current === token) {
            setPreviewingId(null);
            previewAudioRef.current = null;
          }
        };
        audio.onerror = () => {
          if (previewToken.current === token) {
            setPreviewingId(null);
            setError('The preview could not be played.');
          }
        };
        setPreviewBusyId(null);
        setPreviewingId(voice.id);
        await audio.play();
      } catch (err) {
        if (token === previewToken.current) {
          setPreviewBusyId(null);
          setPreviewingId(null);
          setError(err instanceof Error ? err.message : 'Preview failed.');
        }
      }
    },
    [previewingId, stopPreview, locale],
  );

  const pushRecent = useCallback((id: string) => {
    setRecents((prev) => [id, ...prev.filter((x) => x !== id)].slice(0, 12));
  }, []);

  const selectVoice = useCallback(
    (id: string) => {
      stopPreview();
      setCustomVoice(null);
      setVoiceId(id);
      try { localStorage.setItem(VOICE_KEY, id); } catch { /* ignore */ }
      pushRecent(id);
    },
    [stopPreview, pushRecent],
  );

  // Changing language or accent drops a custom design voice (its speaker is fixed).
  const changeLang = useCallback(
    (code: string) => {
      const l = meta?.languages.find((x) => x.code === code);
      if (!l) return;
      stopPreview();
      setCustomVoice(null);
      setLang(l.code);
      setLocale(l.accents[0]?.locale || locale);
    },
    [meta, stopPreview, locale],
  );

  const changeLocale = useCallback(
    (loc: string) => {
      const l = meta?.languages.find((x) => x.accents.some((a) => a.locale === loc));
      if (!l) return;
      stopPreview();
      setCustomVoice(null);
      setLang(l.code);
      setLocale(loc);
    },
    [meta, stopPreview],
  );

  const toggleFavorite = useCallback((id: string) => {
    setFavorites((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);

  const toggleCompare = useCallback((id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  }, []);

  const useDesignVoice = useCallback(
    (candidate: CustomVoice) => {
      stopPreview();
      setCustomVoice(candidate);
      setLang(candidate.language);
      setLocale(candidate.locale);
      setError(null);
      setView('studio');
    },
    [stopPreview],
  );

  const handleGenerate = useCallback(async () => {
    const trimmed = text.trim();
    if (!trimmed) {
      setError('Write some text first.');
      return;
    }
    if (!customVoice && !voiceId) {
      setError('Pick a voice first.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const payload = customVoice
        ? {
            text: trimmed,
            ...settings,
            spec: {
              engineVoice: customVoice.engineVoice,
              rate: customVoice.prosody.rate,
              pitch: customVoice.prosody.pitch,
              volume: customVoice.prosody.volume,
              name: customVoice.name,
            },
          }
        : { text: trimmed, ...settings, voice: voiceId, accent: locale };
      const clip = await generateSpeech(payload);
      setLatest(clip);
      setClips((prev) => [clip, ...prev].slice(0, 200));
      if (!customVoice) pushRecent(voiceId);
      setView('studio');
      window.setTimeout(() => {
        latestRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 120);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Speech could not be generated.');
    } finally {
      setBusy(false);
    }
  }, [text, customVoice, voiceId, locale, settings, pushRecent]);

  const handleDelete = useCallback(async (id: string) => {
    try {
      await deleteClip(id);
      setClips((prev) => prev.filter((c) => c.id !== id));
      setLatest((cur) => (cur && cur.id === id ? null : cur));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete this clip.');
    }
  }, []);

  const navItems: { id: View; label: string; icon: typeof AudioLines }[] = [
    { id: 'studio', label: 'Studio', icon: AudioLines },
    { id: 'voices', label: 'Voices', icon: Library },
    { id: 'design', label: 'Design', icon: Wand2 },
    { id: 'history', label: 'History', icon: History },
  ];

  const activeName = customVoice ? customVoice.name : selectedVoice?.name || 'Choose a voice';
  const activeMeta = customVoice
    ? `${customVoice.speaker.name} · ${customVoice.accentLabel}`
    : selectedVoice
      ? `${selectedVoice.speaker.name} · ${selectedVoice.accentLabel}`
      : '106 signature voices';
  const activeSub = customVoice
    ? 'Custom design voice'
    : selectedVoice
      ? `${genderLabel(selectedVoice.gender)} · ${selectedVoice.age}`
      : 'Pick a voice, language and accent';

  const libraryProps = {
    voices,
    selectedId: customVoice ? null : voiceId,
    onPreview: handlePreview,
    previewingId,
    previewBusyId,
    favorites,
    onToggleFavorite: toggleFavorite,
    recents,
    languages: meta?.languages,
    lang,
    locale,
    onLangChange: changeLang,
    onLocaleChange: changeLocale,
  };

  return (
    <div className="kv-bg min-h-screen lg:flex">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[268px] shrink-0 flex-col border-r border-line/80 bg-ink/70 p-5 backdrop-blur lg:flex">
        <button type="button" onClick={() => setView('studio')} className="mb-8 self-start text-left">
          <Logo />
        </button>
        <nav className="flex flex-col gap-1" aria-label="Main">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition ${
                  active
                    ? 'bg-lime font-semibold text-ink'
                    : 'font-medium text-mut hover:bg-panel hover:text-white'
                }`}
              >
                <Icon className="h-[18px] w-[18px]" />
                {item.label}
                {item.id === 'history' && clips.length > 0 && (
                  <span className={`ml-auto rounded-full px-2 py-0.5 text-[11px] ${active ? 'bg-ink/15 text-ink' : 'bg-panel3 text-mut'}`}>
                    {clips.length}
                  </span>
                )}
                {item.id === 'voices' && (
                  <span className={`ml-auto rounded-full px-2 py-0.5 text-[11px] ${active ? 'bg-ink/15 text-ink' : 'bg-panel3 text-mut'}`}>
                    {meta?.voices || 106}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto space-y-3">
          <div className="rounded-2xl border border-line bg-panel/80 p-4">
            <div className="flex items-end gap-4">
              <div>
                <div className="font-display text-2xl font-extrabold text-white">{meta?.voices || 106}</div>
                <div className="text-[11px] text-mut">signature voices</div>
              </div>
              <div>
                <div className="font-display text-2xl font-extrabold text-white">{meta?.languages.length || 21}</div>
                <div className="text-[11px] text-mut">languages</div>
              </div>
            </div>
            <div className="mt-3 rounded-lg border border-line bg-ink2/60 px-2.5 py-2 text-[11px] text-mut">
              <span className="font-semibold text-white">{meta?.engineVoices || 309}</span> real neural speakers in the
              engine
            </div>
            <ul className="mt-3 space-y-1.5 text-xs text-mut">
              {['No subscription', 'No login', 'No API key', 'No watermark'].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-lime" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <p className="px-1 text-[11px] leading-relaxed text-mut2">
            Independent project. Neural voices come from the free Microsoft Edge read-aloud service. Not affiliated with
            ElevenLabs.
          </p>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        {/* Mobile header */}
        <header className="sticky top-0 z-30 border-b border-line/80 bg-ink/85 backdrop-blur lg:hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <button type="button" onClick={() => setView('studio')} className="text-left">
              <Logo />
            </button>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-lime/30 bg-lime/10 px-2.5 py-1 text-[11px] font-medium text-lime">
              <Sparkles className="h-3 w-3" />
              Free · No sign-up
            </span>
          </div>
          <div className="flex gap-1 px-2.5 pb-2.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  className={`flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs transition ${
                    active ? 'bg-lime font-semibold text-ink' : 'font-medium text-mut'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6 lg:px-10 lg:pt-10">
          {view === 'studio' && (
            <div className="animate-fadeup">
              <div className="mb-6 flex flex-col gap-3 sm:mb-8">
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-line bg-panel px-3 py-1 text-xs text-mut">
                  <Sparkles className="h-3.5 w-3.5 text-lime" />
                  No subscription · No login · No API key
                </span>
                <h1 className="font-display text-[34px] font-extrabold leading-[1.05] tracking-tight text-white sm:text-5xl">
                  Text to <span className="text-lime">Speech</span>
                </h1>
                <p className="max-w-2xl text-sm leading-relaxed text-mut sm:text-base">
                  {meta?.voices || 106} signature voices, {meta?.languages.length || 21} languages and real accents. Add
                  emotion and delivery settings, then download a clean MP3.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.15fr_0.85fr]">
                {/* Composer */}
                <section className="min-w-0 rounded-3xl border border-line bg-panel/90 p-4 shadow-[0_24px_60px_-32px_rgba(0,0,0,0.9)] sm:p-6">
                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    className="group flex w-full items-center gap-3 rounded-2xl border border-line bg-ink2 p-3 text-left transition hover:border-lime/50 sm:gap-3.5 sm:p-3.5"
                    aria-label="Change voice"
                  >
                    {customVoice || selectedVoice ? (
                      <VoiceAvatar name={activeName} size="lg" />
                    ) : (
                      <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-panel3">
                        <Mic className="h-5 w-5 text-mut" />
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate font-display text-lg font-bold text-white sm:text-xl">{activeName}</span>
                        {customVoice && (
                          <span className="shrink-0 rounded-full border border-lime/30 bg-lime/10 px-2 py-0.5 text-[10px] font-semibold text-lime">
                            Custom
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-mut">
                        <span className="truncate">{activeMeta}</span>
                        <span className={customVoice ? 'text-mut2' : genderColor(selectedVoice?.gender || '')}>{activeSub}</span>
                      </span>
                    </span>
                    <span className="hidden items-center gap-1.5 rounded-xl border border-line bg-panel px-3 py-2 text-xs font-medium text-white transition group-hover:border-lime/50 group-hover:text-lime sm:inline-flex">
                      Change voice
                      <ChevronDown className="h-3.5 w-3.5" />
                    </span>
                    <ChevronDown className="h-4 w-4 shrink-0 text-mut sm:hidden" />
                  </button>

                  {/* Language + accent */}
                  <div className="mt-3 grid grid-cols-2 gap-2.5">
                    <label className="block min-w-0">
                      <span className="mb-1.5 block text-[11px] text-mut2">Language</span>
                      <select
                        value={lang}
                        onChange={(e) => changeLang(e.target.value)}
                        className="w-full rounded-xl border border-line bg-ink2 px-3 py-2 text-sm text-white outline-none transition focus:border-lime/60"
                        aria-label="Language"
                      >
                        {(meta?.languages || []).map((l) => (
                          <option key={l.code} value={l.code}>
                            {l.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block min-w-0">
                      <span className="mb-1.5 block text-[11px] text-mut2">Accent</span>
                      <select
                        value={locale}
                        onChange={(e) => changeLocale(e.target.value)}
                        className="w-full rounded-xl border border-line bg-ink2 px-3 py-2 text-sm text-white outline-none transition focus:border-lime/60"
                        aria-label="Accent"
                      >
                        {(langObj?.accents || []).map((a) => (
                          <option key={a.locale} value={a.locale}>
                            {a.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <p className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-mut2">
                    <Mic className="h-3 w-3 shrink-0 text-lime" />
                    Real speaker:
                    <span className="text-mut">
                      {customVoice ? customVoice.speaker.name : selectedVoice?.speaker.name || '…'}
                    </span>
                    <span>· {localeLabel}</span>
                  </p>
                  {langObj && langObj.missing.length > 0 && (
                    <p className="mt-1 text-[11px] leading-relaxed text-mut2">
                      Not in this engine: {langObj.missing.join(', ')}.
                    </p>
                  )}
                  {customVoice && (
                    <div className="mt-3 flex items-start gap-2 rounded-xl border border-lime/25 bg-lime/[0.06] px-3 py-2 text-[11px] leading-relaxed text-mut">
                      <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-lime" />
                      <span>
                        Custom design voice with a fixed real speaker ({customVoice.speaker.name}). Changing language or
                        accent returns to the standard library voices.
                      </span>
                    </div>
                  )}

                  <div className="relative mt-4">
                    <textarea
                      value={text}
                      onChange={(e) => setText(e.target.value.slice(0, MAX_TEXT))}
                      rows={6}
                      placeholder="Type or paste your text here…"
                      className="w-full resize-y rounded-2xl border border-line bg-ink2 p-4 text-[15px] leading-relaxed text-white outline-none transition placeholder:text-mut2 focus:border-lime/60 focus:ring-2 focus:ring-lime/15"
                      aria-label="Text to speak"
                    />
                    <div className="pointer-events-none absolute bottom-3 right-4 rounded-md bg-ink2/90 px-1.5 py-0.5 text-[11px] tabular-nums text-mut2">
                      {text.length}/{MAX_TEXT}
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="text-xs text-mut2">Try an example:</span>
                    {EXAMPLES.map((ex) => (
                      <button
                        key={ex.label}
                        type="button"
                        onClick={() => {
                          setText(ex.text);
                          setError(null);
                        }}
                        className="rounded-full border border-line bg-ink2 px-3 py-1 text-xs text-mut transition hover:border-lime/50 hover:text-lime"
                      >
                        {ex.label}
                      </button>
                    ))}
                    {text && (
                      <button
                        type="button"
                        onClick={() => setText('')}
                        className="ml-auto text-xs text-mut2 transition hover:text-white"
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  {meta && (
                    <StyleControls
                      settings={settings}
                      onChange={(patch) => setSettings((s) => ({ ...s, ...patch }))}
                      emotions={meta.emotions}
                      limits={meta.sliderLimits}
                    />
                  )}

                  {error && (
                    <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-pink/30 bg-pink/10 px-3.5 py-2.5 text-sm text-pink" role="alert">
                      <Info className="mt-0.5 h-4 w-4 shrink-0" />
                      <span className="flex-1">{error}</span>
                      <button type="button" onClick={() => setError(null)} aria-label="Dismiss error">
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleGenerate}
                    disabled={busy || !text.trim()}
                    className="mt-5 inline-flex w-full items-center justify-center gap-2.5 rounded-2xl bg-lime px-5 py-3.5 font-display text-base font-bold text-ink transition hover:bg-lime2 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {busy ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" />
                        Generating speech…
                      </>
                    ) : (
                      <>
                        <AudioLines className="h-5 w-5" />
                        Generate speech
                      </>
                    )}
                  </button>
                  <p className="mt-3 text-center text-[11px] text-mut2">
                    Free · unlimited use · MP3 file · no watermark
                  </p>
                </section>

                {/* Result */}
                <section ref={latestRef} className="flex min-w-0 flex-col gap-4">
                  {busy && (
                    <div className="animate-pop rounded-3xl border border-lime/30 bg-panel/90 p-6">
                      <div className="flex items-center gap-3">
                        <Equalizer bars={6} />
                        <span className="font-grotesk text-sm font-semibold text-white">Generating speech…</span>
                      </div>
                      <p className="mt-3 text-xs text-mut">
                        {activeName} is speaking — this takes a few seconds.
                      </p>
                      <div className="mt-5 space-y-2.5">
                        <div className="h-10 w-full animate-pulse rounded-xl bg-panel3" />
                        <div className="h-3 w-2/3 animate-pulse rounded-full bg-panel3" />
                      </div>
                    </div>
                  )}

                  {!busy && latest && (
                    <div className="animate-pop rounded-3xl border border-lime/25 bg-panel/90 p-5 sm:p-6">
                      <div className="flex items-center gap-3">
                        <VoiceAvatar name={latest.voiceName} size="md" />
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-grotesk text-sm font-semibold text-white">{latest.voiceName}</div>
                          <div className="truncate text-xs text-mut">
                            {latest.speakerName ? `${latest.speakerName} · ` : ''}
                            {latest.localeName} · {timeAgo(latest.createdAt)}
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-lime/15 px-2.5 py-1 text-[11px] font-medium text-lime">
                          <Check className="h-3 w-3" />
                          Ready
                        </span>
                      </div>

                      <audio controls src={latest.url} className="mt-4" preload="metadata" />

                      <a
                        href={latest.url}
                        download={fileNameFor(latest.text, latest.voiceName)}
                        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-lime/40 bg-lime/10 px-4 py-3 text-sm font-semibold text-lime transition hover:bg-lime hover:text-ink"
                      >
                        <Download className="h-4 w-4" />
                        Download MP3
                      </a>

                      <p className="mt-4 max-h-28 overflow-y-auto whitespace-pre-wrap text-xs leading-relaxed text-mut">
                        {latest.text}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] text-mut">
                        {latest.accentLabel && <span className="rounded-md bg-panel3 px-1.5 py-0.5">{latest.accentLabel}</span>}
                        {latest.emotionLabel && latest.emotion !== 'neutral' && (
                          <span className="rounded-md bg-panel3 px-1.5 py-0.5">Emotion: {latest.emotionLabel}</span>
                        )}
                        <span className="rounded-md bg-panel3 px-1.5 py-0.5">Speed {signed(latest.rate, '%')}</span>
                        <span className="rounded-md bg-panel3 px-1.5 py-0.5">Pitch {signed(latest.pitch, ' Hz')}</span>
                        {(latest.pauseMs || 0) > 0 && (
                          <span className="rounded-md bg-panel3 px-1.5 py-0.5">Pauses +{latest.pauseMs} ms</span>
                        )}
                        <span className="rounded-md bg-panel3 px-1.5 py-0.5">MP3</span>
                        {latest.bytes > 0 && <span className="rounded-md bg-panel3 px-1.5 py-0.5">{formatBytes(latest.bytes)}</span>}
                      </div>
                    </div>
                  )}

                  {!busy && !latest && (
                    <div className="flex min-h-[220px] flex-1 flex-col items-center justify-center rounded-3xl border border-dashed border-line bg-panel/40 px-6 py-10 text-center">
                      <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-panel">
                        <Mic className="h-6 w-6 text-lime" />
                      </span>
                      <h2 className="mt-4 font-display text-lg font-bold text-white">Your audio appears here</h2>
                      <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-mut">
                        Pick a voice, choose language and accent, type your text and press{' '}
                        <span className="text-white">Generate speech</span>.
                      </p>
                      <button
                        type="button"
                        onClick={() => setPickerOpen(true)}
                        className="mt-5 rounded-full border border-line bg-panel px-4 py-2 text-xs font-medium text-white transition hover:border-lime/50 hover:text-lime"
                      >
                        Browse {meta?.voices || 106} voices
                      </button>
                    </div>
                  )}

                  {clips.length > 0 && (
                    <div className="rounded-3xl border border-line bg-panel/60 p-4 sm:p-5">
                      <div className="mb-3 flex items-center justify-between">
                        <h2 className="inline-flex items-center gap-2 font-grotesk text-sm font-semibold text-white">
                          <Clock className="h-4 w-4 text-mut" />
                          Recent
                        </h2>
                        <button
                          type="button"
                          onClick={() => setView('history')}
                          className="text-xs text-mut transition hover:text-lime"
                        >
                          See all
                        </button>
                      </div>
                      <ul className="space-y-2">
                        {clips.slice(0, 3).map((c) => (
                          <li key={c.id}>
                            <button
                              type="button"
                              onClick={() => setLatest(c)}
                              className={`flex w-full items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition ${
                                latest?.id === c.id
                                  ? 'border-lime/40 bg-[#171b10]'
                                  : 'border-transparent hover:border-line hover:bg-panel2'
                              }`}
                            >
                              <VoiceAvatar name={c.voiceName} size="sm" />
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-xs font-medium text-white">{c.voiceName}</span>
                                <span className="block truncate text-[11px] text-mut2">{c.text}</span>
                              </span>
                              <Play className="h-3.5 w-3.5 shrink-0 text-mut" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </section>
              </div>
            </div>
          )}

          {view === 'voices' && (
            <div className="animate-fadeup">
              <div className="mb-5">
                <h1 className="font-display text-[32px] font-extrabold tracking-tight text-white sm:text-4xl">Voice Library</h1>
                <p className="mt-2 max-w-3xl text-sm text-mut sm:text-base">
                  {meta?.voices || 106} signature voices for male, female, age, character and creator roles. Filter by
                  category, gender, age and accent. Preview any voice in your language, save favorites and compare up to
                  three voices.
                </p>
              </div>

              <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-line bg-panel/60 px-4 py-3 text-xs leading-relaxed text-mut">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
                <span>
                  <span className="text-white">How these voices work.</span> Every profile is tied to a real Microsoft
                  Edge neural speaker. The engine has {meta?.engineVoices || 309} real speakers in total (44 English, 6
                  German), so some profiles share a speaker and differ in speed, pitch, loudness and character. Edge TTS
                  cannot clone voices or add native emotion styles. Kinovoice shows every limit instead of faking it.
                </span>
              </div>

              <div className="flex max-h-[calc(100vh-250px)] min-h-[480px] flex-col rounded-3xl border border-line bg-panel/80 p-4 sm:p-6">
                <VoiceLibrary
                  {...libraryProps}
                  onSelect={(id) => selectVoice(id)}
                  compareIds={compareIds}
                  onToggleCompare={toggleCompare}
                  onClearCompare={() => setCompareIds([])}
                  onOpenCompare={() => setCompareOpen(true)}
                />
              </div>
            </div>
          )}

          {view === 'design' && meta && (
            <DesignLab
              meta={meta}
              lang={lang}
              locale={locale}
              onLangChange={changeLang}
              onLocaleChange={changeLocale}
              onUse={useDesignVoice}
            />
          )}

          {view === 'design' && !meta && (
            <div className="rounded-3xl border border-dashed border-line bg-panel/40 px-6 py-16 text-center text-sm text-mut">
              Loading the voice engine…
            </div>
          )}

          {view === 'history' && (
            <div className="animate-fadeup">
              <div className="mb-6">
                <h1 className="font-display text-[32px] font-extrabold tracking-tight text-white sm:text-4xl">History</h1>
                <p className="mt-2 max-w-2xl text-sm text-mut sm:text-base">
                  Your latest generations. Download any clip again, or remove it from this browser.
                </p>
              </div>
              {clips.length === 0 ? (
                <div className="flex min-h-[260px] flex-col items-center justify-center rounded-3xl border border-dashed border-line bg-panel/40 px-6 py-10 text-center">
                  <History className="h-7 w-7 text-mut2" />
                  <h2 className="mt-3 font-display text-lg font-bold text-white">No clips yet</h2>
                  <p className="mt-1.5 max-w-xs text-sm text-mut">Generate your first voice clip in the Studio.</p>
                  <button
                    type="button"
                    onClick={() => setView('studio')}
                    className="mt-5 rounded-full bg-lime px-5 py-2.5 text-sm font-semibold text-ink transition hover:bg-lime2"
                  >
                    Open Studio
                  </button>
                </div>
              ) : (
                <ul className="space-y-3">
                  {clips.map((c) => (
                    <li key={c.id} className="rounded-2xl border border-line bg-panel/80 p-4 sm:p-5">
                      <div className="flex items-start gap-3">
                        <VoiceAvatar name={c.voiceName} size="md" />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="font-grotesk text-sm font-semibold text-white">{c.voiceName}</span>
                            <span className="text-xs text-mut">{c.localeName}</span>
                            {c.speakerName && <span className="text-xs text-mut2">· {c.speakerName}</span>}
                            <span className="text-xs text-mut2">· {timeAgo(c.createdAt)}</span>
                          </div>
                          <p className="mt-1 line-clamp-2 whitespace-pre-wrap text-sm leading-relaxed text-mut">{c.text}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <a
                            href={c.url}
                            download={fileNameFor(c.text, c.voiceName)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-ink2 text-mut transition hover:border-lime/50 hover:text-lime"
                            aria-label="Download MP3"
                            title="Download MP3"
                          >
                            <Download className="h-4 w-4" />
                          </a>
                          <button
                            type="button"
                            onClick={() => handleDelete(c.id)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-ink2 text-mut transition hover:border-pink/50 hover:text-pink"
                            aria-label="Delete clip"
                            title="Delete clip"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      <audio controls src={c.url} className="mt-3" preload="metadata" />
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-mut2">
                        {c.emotionLabel && c.emotion !== 'neutral' && (
                          <span className="rounded-md bg-panel3 px-1.5 py-0.5">Emotion: {c.emotionLabel}</span>
                        )}
                        <span className="rounded-md bg-panel3 px-1.5 py-0.5">Speed {signed(c.rate, '%')}</span>
                        <span className="rounded-md bg-panel3 px-1.5 py-0.5">Pitch {signed(c.pitch, ' Hz')}</span>
                        {c.bytes > 0 && <span className="rounded-md bg-panel3 px-1.5 py-0.5">{formatBytes(c.bytes)}</span>}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </main>

        <footer className="border-t border-line/70 px-4 py-6 text-center text-[11px] leading-relaxed text-mut2 sm:px-6">
          <span className="font-grotesk text-mut">Kinovoice</span> — free text to speech. No account, no subscription, no
          watermark. Voices are rendered by the Microsoft Edge read-aloud service and follow its usage terms. Clips
          stay in this browser. Not affiliated with ElevenLabs.
        </footer>
      </div>

      {/* Voice picker modal */}
      {pickerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-6"
          onClick={() => setPickerOpen(false)}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Choose a voice"
            onClick={(e) => e.stopPropagation()}
            className="animate-pop flex max-h-[90vh] w-full max-w-4xl flex-col rounded-t-3xl border border-line bg-panel shadow-2xl sm:rounded-3xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
              <div>
                <h2 className="font-display text-lg font-bold text-white">Choose a voice</h2>
                <p className="text-xs text-mut">
                  {meta?.voices || 106} signature voices · previews in {localeLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-ink2 text-mut transition hover:border-line2 hover:text-white"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col px-4 pb-4 pt-4 sm:px-5 sm:pb-5">
              <VoiceLibrary
                {...libraryProps}
                onSelect={(id) => {
                  selectVoice(id);
                  setPickerOpen(false);
                }}
                autoClose
              />
            </div>
          </div>
        </div>
      )}

      {compareOpen && compareIds.length > 0 && meta && (
        <CompareDialog
          ids={compareIds}
          voices={voices}
          locale={locale}
          localeLabel={localeLabel}
          sampleText={meta.samples[lang] || meta.samples.en}
          onClose={() => setCompareOpen(false)}
          onRemove={(id) => setCompareIds((prev) => prev.filter((x) => x !== id))}
          onUse={(id) => {
            selectVoice(id);
            setCompareOpen(false);
            setView('studio');
          }}
        />
      )}
    </div>
  );
}
