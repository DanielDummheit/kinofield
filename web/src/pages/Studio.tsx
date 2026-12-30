import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { Link, NavLink, useSearchParams } from 'react-router-dom';
import {
  Aperture, ArrowUpRight, Check, ChevronDown, ChevronRight, Clock, Cpu, Dices, Film, HelpCircle, Home as HomeIcon,
  Image as ImageIcon, ImagePlus, LayoutGrid, Layers, Loader2, Monitor, Palette, Plus, Sparkles, Sun, Upload,
  Video as VideoIcon, Volume2, VolumeX, Wand2, X,
} from 'lucide-react';
import GenerationCard from '../components/GenerationCard';
import GenerationLightbox from '../components/GenerationLightbox';
import { LogoMark } from '../components/Logo';
import {
  createGeneration, deleteGeneration, fetchGenerations, fetchMeta, fileToDataUrl, isActive, MODEL_PREVIEW, takeReuse,
} from '../lib/api';
import { useTitle } from '../lib/useTitle';
import type { Aspect, EffectDef, Generation, Meta, Mode, Option, Resolution } from '../lib/types';

type MenuId = null | 'refs' | 'film' | 'camera' | 'palette' | 'lighting' | 'model' | 'resolution' | 'aspect' | 'duration' | 'seed';
type Toast = { id: number; msg: string; kind: 'info' | 'error' };

function SideLink({ to, icon: Icon, label }: { to: string; icon: typeof HomeIcon; label: string }) {
  return (
    <NavLink
      to={to}
      end={to === '/'}
      className={({ isActive: active }) =>
        `flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium transition-colors ${
          active && to !== '/' ? 'bg-white/[0.07] text-white' : 'text-white/60 hover:bg-white/[0.04] hover:text-white'
        }`
      }
    >
      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/[0.06]">
        <Icon size={14} />
      </span>
      {label}
    </NavLink>
  );
}

function OptionMenu({
  options, value, onPick, align = 'left', width = 290,
}: {
  options: Option[];
  value: string;
  onPick: (id: string) => void;
  align?: 'left' | 'right';
  width?: number;
}) {
  return (
    <div
      className={`no-scrollbar absolute top-full z-50 mt-2 max-h-[320px] animate-pop overflow-auto rounded-2xl border border-line2 bg-[#131419] p-1.5 shadow-2xl shadow-black/80 ${
        align === 'right' ? 'right-0' : 'left-0'
      }`}
      style={{ width, maxWidth: 'min(320px, calc(100vw - 2rem))' }}
      role="listbox"
    >
      {options.map((o) => (
        <button
          key={o.id}
          role="option"
          aria-selected={value === o.id}
          onClick={() => onPick(o.id)}
          className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-white/[0.05] ${
            value === o.id ? 'bg-white/[0.07]' : ''
          }`}
        >
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] font-semibold text-white">{o.name}</span>
            {o.hint && <span className="block truncate text-[11.5px] text-mut2">{o.hint}</span>}
          </span>
          {value === o.id && <Check size={15} className="shrink-0 text-lime" />}
        </button>
      ))}
    </div>
  );
}

function Chip({
  icon: Icon, label, value, open, onClick, children,
}: {
  icon: typeof Plus;
  label: string;
  value: string;
  open: boolean;
  onClick: () => void;
  children?: ReactNode;
}) {
  return (
    <div className="relative shrink-0">
      <button
        onClick={onClick}
        aria-expanded={open}
        className={`flex items-center gap-2.5 rounded-xl px-3 py-2 transition-colors ${open ? 'bg-panel3' : 'bg-panel2 hover:bg-panel3'}`}
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.06] text-white/85">
          <Icon size={15} />
        </span>
        <span className="text-left leading-tight">
          <span className="block text-[10px] font-semibold uppercase tracking-wide text-mut2">{label}</span>
          <span className="block text-[13px] font-semibold text-white">{value}</span>
        </span>
        <ChevronRight size={14} className={`ml-1 text-mut2 transition-transform ${open ? 'rotate-90' : ''}`} />
      </button>
      {children}
    </div>
  );
}

export default function Studio() {
  useTitle('Cinema Studio — Kinofield');
  const [meta, setMeta] = useState<Meta | null>(null);
  const [gens, setGens] = useState<Generation[]>([]);
  const [modelId, setModelId] = useState('cine-2-5');
  const [mode, setMode] = useState<Mode>('video');
  const [aspect, setAspect] = useState<Aspect>('16:9');
  const [resolution, setResolution] = useState<Resolution>('1080p');
  const [duration, setDuration] = useState(5);
  const [camera, setCamera] = useState('auto');
  const [film, setFilm] = useState('auto');
  const [palette, setPalette] = useState('auto');
  const [lighting, setLighting] = useState('auto');
  const [sound, setSound] = useState(true);
  const [seed, setSeed] = useState<number | null>(null);
  const [prompt, setPrompt] = useState('');
  const [ref, setRef] = useState<{ dataUrl: string; name: string } | null>(null);
  const [menu, setMenu] = useState<MenuId>(null);
  const [lightboxId, setLightboxId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [busy, setBusy] = useState(false);
  const [selectedEffect, setSelectedEffect] = useState<string | null>(null);

  const promptRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const feedRef = useRef<HTMLDivElement>(null);
  const applied = useRef(false);
  const [searchParams] = useSearchParams();

  const toast = useCallback((msg: string, kind: 'info' | 'error' = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, msg, kind }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3600);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const r = await fetchGenerations(60);
      setGens(r.generations);
    } catch {
      /* the polling loop tries again */
    }
  }, []);

  const applyEffect = useCallback((e: EffectDef) => {
    setSelectedEffect(e.id);
    setPrompt(e.prompt);
    setModelId(e.model);
    setAspect(e.aspect);
    setCamera(e.camera);
    setFilm(e.film);
    setPalette(e.palette);
    setLighting(e.lighting);
    setMode('video');
    setDuration(5);
    setSeed(null);
  }, []);

  const applyReuse = useCallback((g: Generation) => {
    setPrompt(g.prompt);
    setMode(g.mode);
    setModelId(g.model);
    setAspect(g.aspect);
    setResolution(g.resolution);
    setDuration(g.duration);
    setCamera(g.camera);
    setFilm(g.film);
    setPalette(g.palette);
    setLighting(g.lighting);
    setSound(g.sound);
    setSeed(null);
  }, []);

  useEffect(() => {
    refresh();
    fetchMeta()
      .then((m) => {
        setMeta(m);
        if (applied.current) return;
        applied.current = true;
        const reused = takeReuse();
        if (reused) {
          setPrompt(reused.prompt);
          setMode(reused.mode);
          setModelId(reused.model);
          setAspect(reused.aspect);
          setResolution(reused.resolution);
          setDuration(reused.duration);
          setCamera(reused.camera);
          setFilm(reused.film);
          setPalette(reused.palette);
          setLighting(reused.lighting);
          setSound(reused.sound);
          setSeed(null);
          return;
        }
        const presetId = searchParams.get('preset');
        if (presetId) {
          const e = m.effects.find((x) => x.id === presetId);
          if (e) {
            applyEffect(e);
            return;
          }
        }
        const p = searchParams.get('prompt');
        if (p) setPrompt(p.slice(0, 800));
        const model = searchParams.get('model');
        if (model && m.models.some((x) => x.id === model)) setModelId(model);
        const asp = searchParams.get('aspect');
        if (asp && (m.aspects as string[]).includes(asp)) setAspect(asp as Aspect);
        if (searchParams.get('mode') === 'image') setMode('image');
        if (searchParams.get('ref') === '1') setMenu('refs');
      })
      .catch(() => toast('Could not open local storage in this browser.', 'error'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hasActive = useMemo(() => gens.some(isActive), [gens]);
  useEffect(() => {
    if (!hasActive) return;
    const t = window.setInterval(refresh, 900);
    return () => window.clearInterval(t);
  }, [hasActive, refresh]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenu(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const model = meta?.models.find((m) => m.id === modelId) || null;
  const previewFor = (id: string) => meta?.effects.find((e) => e.id === MODEL_PREVIEW[id]);
  const labelOf = (list: Option[] | undefined, id: string) => list?.find((o) => o.id === id)?.name || 'Auto';
  const lightboxGen = gens.find((g) => g.id === lightboxId) || null;

  const generate = async () => {
    if (busy) return;
    if (!prompt.trim() && !ref) {
      toast('Describe your scene first — or add a reference image.');
      promptRef.current?.focus();
      return;
    }
    if (mode === 'image' && ref) {
      toast('Reference images animate in Video mode. Switch to Video.', 'error');
      return;
    }
    setBusy(true);
    try {
      const body: Record<string, unknown> = {
        prompt: prompt.trim() || 'Animate this reference image',
        mode, model: modelId, aspect, resolution, duration, camera, film, palette, lighting, sound,
      };
      if (seed != null) body.seed = seed;
      if (ref) {
        body.reference = ref.dataUrl;
        body.refName = ref.name;
      }
      const rec = await createGeneration(body);
      setGens((prev) => [rec, ...prev.filter((g) => g.id !== rec.id)]);
      window.setTimeout(() => feedRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : 'Could not start the render.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (g: Generation) => {
    try {
      await deleteGeneration(g.id);
      setGens((prev) => prev.filter((x) => x.id !== g.id));
      if (lightboxId === g.id) setLightboxId(null);
      toast('Deleted.');
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : 'Could not delete this render.', 'error');
    }
  };

  const handleReuse = (g: Generation) => {
    applyReuse(g);
    setSelectedEffect(null);
    setMenu(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.setTimeout(() => promptRef.current?.focus(), 350);
    toast('Settings loaded — press Generate for a new take.');
  };

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (!f.type.startsWith('image/')) {
      toast('Use an image file (PNG, JPG or WebP).', 'error');
      return;
    }
    if (f.size > 10 * 1024 * 1024) {
      toast('That image is larger than 10 MB. Try a smaller one.', 'error');
      return;
    }
    try {
      const dataUrl = await fileToDataUrl(f);
      setRef({ dataUrl, name: f.name.slice(0, 60) });
      setMode('video');
      setMenu(null);
      toast('Reference added — it becomes the first frame of your video.');
    } catch {
      toast('Could not read that image.', 'error');
    }
  };

  const resetAll = () => {
    setPrompt('');
    setRef(null);
    setSelectedEffect(null);
    setMode('video');
    setCamera('auto');
    setFilm('auto');
    setPalette('auto');
    setLighting('auto');
    setAspect('16:9');
    setResolution('1080p');
    setDuration(5);
    setSeed(null);
    setSound(true);
    setMenu(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.setTimeout(() => promptRef.current?.focus(), 300);
  };

  const focusPrompt = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.setTimeout(() => promptRef.current?.focus(), 300);
  };

  return (
    <div className="min-h-screen bg-ink text-white">
      <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={onFile} />

      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[244px] flex-col border-r border-line bg-[#0b0c10] p-3 lg:flex">
        <Link to="/" className="flex items-center gap-2.5 rounded-2xl px-2 py-2 transition-colors hover:bg-white/[0.04]">
          <LogoMark size={30} />
          <span className="font-grotesk text-[16.5px] font-bold tracking-tight">Cinema Studio</span>
          <ChevronDown size={15} className="ml-auto text-mut2" />
        </Link>
        <nav className="mt-3 space-y-1" aria-label="Studio">
          <SideLink to="/" icon={HomeIcon} label="Home" />
          <SideLink to="/generations" icon={LayoutGrid} label="My generations" />
          <SideLink to="/explore" icon={Wand2} label="Effects" />
          <SideLink to="/ai/video" icon={HelpCircle} label="How it works" />
        </nav>
        <div className="mt-6 px-2 text-[10.5px] font-bold uppercase tracking-[0.14em] text-mut2">Projects</div>
        <button
          onClick={resetAll}
          className="mt-2 flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] font-medium text-white/60 transition-colors hover:bg-white/[0.04] hover:text-white"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/[0.06]">
            <Plus size={14} />
          </span>
          New project
        </button>
        {selectedEffect && meta && (
          <div className="mt-4 rounded-xl border border-lime/20 bg-lime/[0.06] px-3 py-2.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-lime/80">Effect loaded</div>
            <div className="mt-0.5 text-[13px] font-semibold text-white">
              {meta.effects.find((e) => e.id === selectedEffect)?.name}
            </div>
          </div>
        )}
        <div className="mt-auto space-y-2">
          <Link
            to="/pricing"
            className="relative flex items-center justify-center gap-2 rounded-2xl border border-line bg-panel px-3 py-2.5 text-[13px] font-semibold text-white transition-colors hover:border-white/25"
          >
            <span className="text-pink">◆</span> Pricing
            <span className="absolute -right-1.5 -top-2 rotate-3 rounded-full bg-lime px-1.5 py-[1px] text-[9px] font-extrabold uppercase tracking-wide text-black">
              Free
            </span>
          </Link>
          <button onClick={focusPrompt} className="btn-lime w-full px-4 py-3 text-[13.5px]">
            Start creating
          </button>
        </div>
      </aside>

      <main className="min-h-screen lg:pl-[244px]">
        {/* Mobile top bar */}
        <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-[#0b0c10]/90 px-4 backdrop-blur lg:hidden">
          <Link to="/" className="flex items-center gap-2">
            <LogoMark size={26} />
            <span className="font-grotesk text-[15px] font-bold">Cinema Studio</span>
          </Link>
          <div className="flex items-center gap-1">
            <Link to="/explore" className="rounded-lg px-2.5 py-1.5 text-[12px] font-semibold text-white/70 hover:text-white">
              Effects
            </Link>
            <Link to="/generations" className="rounded-lg px-2.5 py-1.5 text-[12px] font-semibold text-white/70 hover:text-white">
              Gallery
            </Link>
            <Link to="/pricing" className="rounded-lg px-2.5 py-1.5 text-[12px] font-semibold text-lime">
              Free
            </Link>
          </div>
        </div>

        <div className="mx-auto max-w-[1180px] px-4 pb-24 pt-5 sm:px-6 lg:pt-7">
          {/* Model strip */}
          <div className="no-scrollbar flex items-stretch justify-start gap-3 overflow-x-auto pb-1 lg:justify-center">
            {meta?.models.map((m) => {
              const active = m.id === modelId;
              const prev = previewFor(m.id);
              return (
                <button
                  key={m.id}
                  onClick={() => {
                    setModelId(m.id);
                    if (selectedEffect) setSelectedEffect(null);
                  }}
                  className={`relative shrink-0 overflow-hidden rounded-2xl border text-left transition-all duration-300 ${
                    active
                      ? 'h-[150px] w-[280px] border-lime/60 ring-2 ring-lime/40 sm:w-[330px]'
                      : 'h-[118px] w-[210px] border-line opacity-70 hover:opacity-100 sm:w-[230px]'
                  }`}
                  aria-pressed={active}
                >
                  {prev?.poster ? (
                    <img src={prev.poster} alt="" className="absolute inset-0 h-full w-full object-cover" />
                  ) : (
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,#2b2158,transparent_60%),radial-gradient(circle_at_80%_80%,#124a5b,transparent_55%)]" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/35 to-black/5" />
                  {m.badge && (
                    <span
                      className={`absolute left-3 top-3 rounded-full px-2 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wide ${
                        active ? 'bg-lime text-black' : 'bg-black/60 text-lime backdrop-blur'
                      }`}
                    >
                      {m.badge}
                    </span>
                  )}
                  <div className="absolute inset-x-3.5 bottom-3">
                    <div className={`display leading-none text-white ${active ? 'text-[24px]' : 'text-[18px]'}`}>
                      {m.name}
                    </div>
                    <div className="mt-1 text-[11px] text-white/65">{m.tagline}</div>
                  </div>
                </button>
              );
            })}
            {!meta &&
              [0, 1, 2].map((i) => (
                <div key={i} className="shimmer h-[130px] w-[250px] shrink-0 rounded-2xl border border-line bg-panel" />
              ))}
          </div>

          {/* Heading */}
          <div className="mt-7 text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-line bg-panel px-3 py-1 text-[11px] font-semibold text-mut">
              <span className="h-1.5 w-1.5 rounded-full bg-lime animate-pulse-soft" /> Free forever · no account · no credits
            </div>
            <h1 className="display mx-auto mt-4 max-w-[920px] text-[34px] leading-[0.92] sm:text-[56px] lg:text-[68px]">
              TURN WORDS INTO <span className="text-grad-lime">MOTION</span>
            </h1>
            <p className="mx-auto mt-3 max-w-[580px] text-[13.5px] leading-relaxed text-mut">
              Type a scene, pick a camera move and a film look. Kinofield paints the first frame and renders a real
              Full HD clip — free, every time.
            </p>
          </div>

          {/* Composer */}
          <div className="relative mx-auto mt-8 w-full max-w-[1000px] rounded-[28px] border border-line bg-panel p-2.5 shadow-[0_40px_90px_-40px_rgba(0,0,0,0.9)]">
            <div className="flex flex-wrap items-center gap-2 px-1 pb-0.5 pt-0.5">
              <Chip
                icon={Plus}
                label="References"
                value={ref ? '1/50' : '0/50'}
                open={menu === 'refs'}
                onClick={() => setMenu(menu === 'refs' ? null : 'refs')}
              >
                {menu === 'refs' && (
                  <div className="absolute left-0 top-full z-50 mt-2 w-[300px] max-w-[calc(100vw-2rem)] animate-pop rounded-2xl border border-line2 bg-[#131419] p-3 shadow-2xl shadow-black/80">
                    {ref ? (
                      <div className="flex items-center gap-3">
                        <img src={ref.dataUrl} alt="" className="h-12 w-12 rounded-lg object-cover" />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[12.5px] font-semibold text-white">{ref.name}</div>
                          <div className="text-[11px] text-mut2">Becomes the first frame of your video</div>
                        </div>
                        <button
                          onClick={() => {
                            setRef(null);
                            setMenu(null);
                          }}
                          aria-label="Remove reference"
                          className="rounded-full p-1.5 text-mut hover:bg-white/10 hover:text-white"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          onClick={() => fileRef.current?.click()}
                          className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-line2 px-3 py-3.5 text-[13px] font-semibold text-white transition-colors hover:border-lime/60 hover:text-lime"
                        >
                          <Upload size={15} /> Upload an image
                        </button>
                        <p className="mt-2 text-[11.5px] leading-relaxed text-mut2">
                          A reference image is animated as your first frame (image-to-video). PNG, JPG or WebP, up to
                          10 MB.
                        </p>
                      </>
                    )}
                  </div>
                )}
              </Chip>

              <Chip
                icon={Film}
                label="Film setup"
                value={labelOf(meta?.films, film)}
                open={menu === 'film'}
                onClick={() => setMenu(menu === 'film' ? null : 'film')}
              >
                {menu === 'film' && (
                  <OptionMenu options={meta?.films || []} value={film} onPick={(v) => { setFilm(v); setMenu(null); }} />
                )}
              </Chip>

              <Chip
                icon={Aperture}
                label="Camera"
                value={labelOf(meta?.cameras, camera)}
                open={menu === 'camera'}
                onClick={() => setMenu(menu === 'camera' ? null : 'camera')}
              >
                {menu === 'camera' && (
                  <OptionMenu options={meta?.cameras || []} value={camera} onPick={(v) => { setCamera(v); setMenu(null); }} />
                )}
              </Chip>

              <Chip
                icon={Palette}
                label="Color palette"
                value={labelOf(meta?.palettes, palette)}
                open={menu === 'palette'}
                onClick={() => setMenu(menu === 'palette' ? null : 'palette')}
              >
                {menu === 'palette' && (
                  <OptionMenu options={meta?.palettes || []} value={palette} onPick={(v) => { setPalette(v); setMenu(null); }} />
                )}
              </Chip>

              <Chip
                icon={Sun}
                label="Lighting"
                value={labelOf(meta?.lighting, lighting)}
                open={menu === 'lighting'}
                onClick={() => setMenu(menu === 'lighting' ? null : 'lighting')}
              >
                {menu === 'lighting' && (
                  <OptionMenu options={meta?.lighting || []} value={lighting} onPick={(v) => { setLighting(v); setMenu(null); }} />
                )}
              </Chip>
            </div>

            <div className="relative mt-2 rounded-[22px] border border-line/80 bg-[#0b0c10] p-4 sm:p-5">
              {selectedEffect && meta && (
                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-lime/25 bg-lime/[0.07] px-3 py-1 text-[11.5px] font-semibold text-lime">
                  <Wand2 size={12} /> Effect loaded: {meta.effects.find((e) => e.id === selectedEffect)?.name}
                  <button
                    onClick={() => setSelectedEffect(null)}
                    aria-label="Clear effect"
                    className="ml-0.5 rounded-full p-0.5 hover:bg-lime/20"
                  >
                    <X size={11} />
                  </button>
                </div>
              )}
              {ref && (
                <div className="mb-3 flex w-fit max-w-full items-center gap-3 rounded-xl border border-line bg-panel2 p-2 pr-3">
                  <img src={ref.dataUrl} alt="" className="h-12 w-12 rounded-lg object-cover" />
                  <div className="min-w-0">
                    <div className="truncate text-[12.5px] font-semibold text-white">{ref.name}</div>
                    <div className="text-[11px] text-mut2">Animated as your first frame</div>
                  </div>
                  <button
                    onClick={() => setRef(null)}
                    aria-label="Remove reference"
                    className="rounded-full p-1.5 text-mut hover:bg-white/10 hover:text-white"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}

              <textarea
                ref={promptRef}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value.slice(0, 800))}
                rows={3}
                placeholder="Describe your scene — e.g. a neon-lit rain alley with a lone figure under an umbrella"
                className="w-full resize-none bg-transparent text-[16px] leading-relaxed text-white outline-none placeholder:text-white/25 sm:text-[17px]"
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                    e.preventDefault();
                    generate();
                  }
                }}
              />

              <div className="mt-3 flex flex-wrap items-center gap-1.5 sm:gap-2">
                {/* Mode */}
                <div className="flex rounded-xl border border-line bg-panel2 p-1">
                  <button
                    onClick={() => setMode('image')}
                    className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-semibold transition-colors ${
                      mode === 'image' ? 'bg-white text-black' : 'text-mut hover:text-white'
                    }`}
                  >
                    <ImageIcon size={13} /> Image
                  </button>
                  <button
                    onClick={() => setMode('video')}
                    className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-semibold transition-colors ${
                      mode === 'video' ? 'bg-white text-black' : 'text-mut hover:text-white'
                    }`}
                  >
                    <VideoIcon size={13} /> Video
                  </button>
                </div>

                <button
                  onClick={() => fileRef.current?.click()}
                  title="Add a reference image"
                  aria-label="Add a reference image"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-panel2 text-white/75 transition-colors hover:border-white/25 hover:text-white"
                >
                  <ImagePlus size={16} />
                </button>

                {/* Model */}
                <div className="relative">
                  <button onClick={() => setMenu(menu === 'model' ? null : 'model')} className="pill-btn">
                    <Cpu size={14} className="text-lime" /> {model?.name || 'Model'} <ChevronDown size={13} />
                  </button>
                  {menu === 'model' && (
                    <OptionMenu
                      options={meta?.models || []}
                      value={modelId}
                      onPick={(v) => {
                        setModelId(v);
                        setMenu(null);
                      }}
                    />
                  )}
                </div>

                {/* Resolution */}
                <div className="relative">
                  <button onClick={() => setMenu(menu === 'resolution' ? null : 'resolution')} className="pill-btn">
                    <Monitor size={14} /> {resolution} <ChevronDown size={13} />
                  </button>
                  {menu === 'resolution' && (
                    <OptionMenu
                      align="right"
                      width={230}
                      value={resolution}
                      onPick={(v) => {
                        setResolution(v as Resolution);
                        setMenu(null);
                      }}
                      options={(meta?.resolutions || ['720p', '1080p']).map((r) => ({
                        id: r,
                        name: r === '1080p' ? '1080p — Full HD' : '720p — HD',
                        hint: r === '1080p' ? 'Sharpest output, slightly slower' : 'Faster renders',
                      }))}
                    />
                  )}
                </div>

                {/* Aspect */}
                <div className="relative">
                  <button onClick={() => setMenu(menu === 'aspect' ? null : 'aspect')} className="pill-btn">
                    <Layers size={14} /> {aspect} <ChevronDown size={13} />
                  </button>
                  {menu === 'aspect' && (
                    <OptionMenu
                      align="right"
                      width={240}
                      value={aspect}
                      onPick={(v) => {
                        setAspect(v as Aspect);
                        setMenu(null);
                      }}
                      options={(meta?.aspects || ['16:9', '9:16', '1:1', '4:3']).map((a) => ({
                        id: a,
                        name: a,
                        hint:
                          a === '16:9'
                            ? 'Landscape — YouTube, desktop'
                            : a === '9:16'
                              ? 'Portrait — Shorts, Reels, TikTok'
                              : a === '1:1'
                                ? 'Square — feed posts'
                                : 'Classic 4:3 frame',
                      }))}
                    />
                  )}
                </div>

                {/* Duration */}
                {mode === 'video' && (
                  <div className="relative">
                    <button onClick={() => setMenu(menu === 'duration' ? null : 'duration')} className="pill-btn">
                      <Clock size={14} /> {duration}s <ChevronDown size={13} />
                    </button>
                    {menu === 'duration' && (
                      <OptionMenu
                        align="right"
                        width={220}
                        value={String(duration)}
                        onPick={(v) => {
                          setDuration(Number(v));
                          setMenu(null);
                        }}
                        options={(meta?.durations || [3, 5, 8, 10]).map((d) => ({
                          id: String(d),
                          name: `${d} seconds`,
                          hint: d <= 3 ? 'Quick take' : d <= 5 ? 'Standard clip' : d <= 8 ? 'Longer scene' : 'Extended cut',
                        }))}
                      />
                    )}
                  </div>
                )}

                {/* Sound */}
                {mode === 'video' && (
                  <button
                    onClick={() => setSound((s) => !s)}
                    className="pill-btn px-2.5"
                    title={sound ? 'Ambient sound: on' : 'Ambient sound: off'}
                    aria-label={sound ? 'Turn sound off' : 'Turn sound on'}
                    aria-pressed={sound}
                  >
                    {sound ? <Volume2 size={15} className="text-lime" /> : <VolumeX size={15} className="text-mut2" />}
                  </button>
                )}

                {/* Seed */}
                <div className="relative">
                  <button onClick={() => setMenu(menu === 'seed' ? null : 'seed')} className="pill-btn">
                    <Dices size={14} /> {seed ?? 'Random'} <ChevronDown size={13} />
                  </button>
                  {menu === 'seed' && (
                    <div className="absolute right-0 top-full z-50 mt-2 w-[260px] animate-pop rounded-2xl border border-line2 bg-[#131419] p-3 shadow-2xl shadow-black/80">
                      <label className="block text-[11px] font-semibold uppercase tracking-wide text-mut2">Seed</label>
                      <div className="mt-2 flex gap-2">
                        <input
                          type="number"
                          min={1}
                          max={999999}
                          value={seed ?? ''}
                          onChange={(e) =>
                            setSeed(e.target.value ? Math.max(1, Math.min(999999, Number(e.target.value) || 1)) : null)
                          }
                          placeholder="Random"
                          className="h-9 min-w-0 flex-1 rounded-lg border border-line bg-ink2 px-2.5 text-[13px] text-white outline-none focus:border-lime/50"
                        />
                        <button
                          onClick={() => {
                            setSeed(Math.floor(1 + Math.random() * 999999));
                            setMenu(null);
                          }}
                          className="rounded-lg bg-white/[0.08] px-3 text-[12px] font-semibold text-white hover:bg-white/15"
                        >
                          Roll
                        </button>
                      </div>
                      <p className="mt-2 text-[11px] leading-relaxed text-mut2">
                        Same prompt and seed give the same first frame. Leave empty for a fresh take every time.
                      </p>
                    </div>
                  )}
                </div>

                <button
                  onClick={generate}
                  disabled={busy}
                  className="btn-lime ml-auto h-[56px] min-w-[172px] flex-col gap-0 rounded-2xl px-5 leading-none"
                >
                  <span className="flex items-center gap-1.5 text-[15px] font-extrabold tracking-wide">
                    {busy ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={15} />} GENERATE
                  </span>
                  <span className="mt-1 text-[10px] font-bold tracking-[0.14em] opacity-70">
                    {mode === 'video' ? 'FREE ∞' : 'FREE'}
                  </span>
                </button>
              </div>
              <div className="mt-2 text-right text-[10.5px] text-mut2">
                Ctrl / ⌘ + Enter to generate · {mode === 'video' ? `${resolution === '1080p' ? 'Full HD' : 'HD'} clip, ${duration}s` : 'still image'} · runs in your browser
              </div>
            </div>
          </div>

          {/* Feed */}
          <div ref={feedRef} id="generations" className="mx-auto mt-16 w-full max-w-[1120px] scroll-mt-6">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="display text-[26px] sm:text-[38px]">MY GENERATIONS</h2>
                <p className="mt-1 text-[13px] text-mut">Every clip stays in this browser — download it any time.</p>
              </div>
              <Link
                to="/generations"
                className="hidden items-center gap-1 text-[13px] font-semibold text-mut transition-colors hover:text-lime sm:flex"
              >
                Open gallery <ArrowUpRight size={15} />
              </Link>
            </div>

            {gens.length === 0 ? (
              <div className="mt-5 flex flex-col items-center justify-center rounded-3xl border border-dashed border-line2 bg-panel/50 px-6 py-14 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-lime/10 text-lime">
                  <Sparkles size={22} />
                </div>
                <h3 className="mt-4 text-[17px] font-semibold text-white">Nothing rendered yet</h3>
                <p className="mt-1.5 max-w-md text-[13.5px] leading-relaxed text-mut">
                  Write a prompt above and press Generate — or load a ready-made effect and make it yours.
                </p>
                <Link to="/explore" className="btn-lime mt-5 px-5 py-2.5 text-[13px]">
                  <Wand2 size={15} /> Browse effects
                </Link>
              </div>
            ) : (
              <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {gens.map((g) => (
                  <GenerationCard
                    key={g.id}
                    gen={g}
                    meta={meta}
                    onOpen={(x) => setLightboxId(x.id)}
                    onDelete={handleDelete}
                    onReuse={handleReuse}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      {menu && <div className="fixed inset-0 z-40" onClick={() => setMenu(null)} />}

      {lightboxGen && (
        <GenerationLightbox
          gen={lightboxGen}
          meta={meta}
          onClose={() => setLightboxId(null)}
          onReuse={handleReuse}
          onDelete={handleDelete}
        />
      )}

      {toasts.length > 0 && (
        <div className="pointer-events-none fixed bottom-6 left-1/2 z-[120] flex w-full max-w-md -translate-x-1/2 flex-col items-center gap-2 px-4">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`animate-pop rounded-full px-4 py-2.5 text-[13px] font-semibold shadow-2xl ${
                t.kind === 'error' ? 'bg-red-500 text-white' : 'bg-white text-black'
              }`}
            >
              {t.msg}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
