import { useMemo, useState } from 'react';
import { Check, Clock, GitCompareArrows, Heart, Mic, Play, Search, Square } from 'lucide-react';
import type { Category, Language, Voice } from '../lib/types';
import { VoiceAvatar } from './VoiceAvatar';
import { AGE_GROUPS, CATEGORIES, genderColor, genderLabel } from '../lib/format';

type Props = {
  voices: Voice[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onPreview: (voice: Voice) => void;
  previewingId: string | null;
  previewBusyId?: string | null;
  autoClose?: boolean;
  favorites?: string[];
  onToggleFavorite?: (id: string) => void;
  recents?: string[];
  compareIds?: string[];
  onToggleCompare?: (id: string) => void;
  onClearCompare?: () => void;
  onOpenCompare?: () => void;
  languages?: Language[];
  lang?: string;
  locale?: string;
  onLangChange?: (code: string) => void;
  onLocaleChange?: (locale: string) => void;
};

export function VoiceLibrary({
  voices,
  selectedId,
  onSelect,
  onPreview,
  previewingId,
  previewBusyId,
  autoClose,
  favorites = [],
  onToggleFavorite,
  recents = [],
  compareIds = [],
  onToggleCompare,
  onClearCompare,
  onOpenCompare,
  languages,
  lang,
  locale,
  onLangChange,
  onLocaleChange,
}: Props) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | Category>('all');
  const [gender, setGender] = useState('all');
  const [ageGroup, setAgeGroup] = useState('all');
  const [homeAccent, setHomeAccent] = useState('all');
  const [favOnly, setFavOnly] = useState(false);
  const [recentOnly, setRecentOnly] = useState(false);

  const langObj = languages?.find((l) => l.code === lang);

  const accents = useMemo(() => {
    const set = new Set<string>();
    for (const v of voices) set.add(v.home.accent);
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [voices]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = voices.filter((v) => {
      if (category !== 'all' && v.category !== category) return false;
      if (gender !== 'all' && v.gender !== gender) return false;
      if (ageGroup !== 'all' && v.ageGroup !== ageGroup) return false;
      if (homeAccent !== 'all' && v.home.accent !== homeAccent) return false;
      if (favOnly && !favorites.includes(v.id)) return false;
      if (recentOnly && !recents.includes(v.id)) return false;
      if (!q) return true;
      const hay = `${v.name} ${v.description} ${(v.tags || []).join(' ')} ${v.gender} ${v.age} ${v.home.accent} ${v.category} ${v.speaker.name}`.toLowerCase();
      return hay.includes(q);
    });
    if (recentOnly) {
      return [...list].sort((a, b) => recents.indexOf(a.id) - recents.indexOf(b.id));
    }
    return list;
  }, [voices, query, category, gender, ageGroup, homeAccent, favOnly, recentOnly, favorites, recents]);

  const hasFilter =
    query.trim() !== '' || category !== 'all' || gender !== 'all' || ageGroup !== 'all' || homeAccent !== 'all' || favOnly || recentOnly;
  const resetFilters = () => {
    setQuery('');
    setCategory('all');
    setGender('all');
    setAgeGroup('all');
    setHomeAccent('all');
    setFavOnly(false);
    setRecentOnly(false);
  };

  return (
    <div className="flex min-h-0 flex-col">
      <div className="flex flex-col gap-3 border-b border-line px-1 pb-4 sm:px-0">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mut2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search voices, styles, characters, moods…"
            className="w-full rounded-xl border border-line bg-ink2 py-2.5 pl-10 pr-3 text-sm text-white outline-none transition placeholder:text-mut2 focus:border-lime/60 focus:ring-2 focus:ring-lime/15"
            aria-label="Search voices"
          />
        </div>

        {languages && lang && locale && onLangChange && onLocaleChange && (
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-mut2">Hear in</span>
              <select
                value={lang}
                onChange={(e) => onLangChange(e.target.value)}
                className="rounded-lg border border-line bg-ink2 px-2.5 py-1.5 text-xs text-white outline-none focus:border-lime/60"
                aria-label="Preview language"
              >
                {languages.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
              <select
                value={locale}
                onChange={(e) => onLocaleChange(e.target.value)}
                className="min-w-0 flex-1 rounded-lg border border-line bg-ink2 px-2.5 py-1.5 text-xs text-white outline-none focus:border-lime/60 sm:flex-none"
                aria-label="Preview accent"
              >
                {(langObj?.accents || []).map((a) => (
                  <option key={a.locale} value={a.locale}>
                    {a.label}
                  </option>
                ))}
              </select>
              <span className="ml-auto shrink-0 text-xs text-mut2">
                {filtered.length} of {voices.length} voices
              </span>
            </div>
            {langObj && langObj.missing.length > 0 && (
              <p className="text-[11px] leading-relaxed text-mut2">
                Not in this engine for {langObj.label}: {langObj.missing.join(', ')}.
              </p>
            )}
          </div>
        )}

        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                category === c.id
                  ? 'border-lime bg-lime text-ink'
                  : 'border-line bg-panel text-mut hover:border-line2 hover:text-white'
              }`}
            >
              {c.label}
            </button>
          ))}
          <span className="mx-0.5 h-4 w-px shrink-0 bg-line" />
          {onToggleFavorite && (
            <button
              type="button"
              onClick={() => setFavOnly((v) => !v)}
              className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                favOnly ? 'border-pink/70 bg-pink/15 text-pink' : 'border-line bg-panel text-mut hover:border-line2 hover:text-white'
              }`}
              aria-pressed={favOnly}
            >
              <Heart className={`h-3 w-3 ${favOnly ? 'fill-pink' : ''}`} />
              Favorites
              <span className="text-[10px] opacity-70">{favorites.length}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setRecentOnly((v) => !v)}
            className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
              recentOnly ? 'border-lime/70 bg-lime/15 text-lime' : 'border-line bg-panel text-mut hover:border-line2 hover:text-white'
            }`}
            aria-pressed={recentOnly}
          >
            <Clock className="h-3 w-3" />
            Recent
            <span className="text-[10px] opacity-70">{recents.length}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={gender}
            onChange={(e) => setGender(e.target.value)}
            className="rounded-lg border border-line bg-ink2 px-2.5 py-1.5 text-xs text-mut outline-none focus:border-lime/60"
            aria-label="Filter by gender"
          >
            <option value="all">All genders</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
          </select>
          <select
            value={ageGroup}
            onChange={(e) => setAgeGroup(e.target.value)}
            className="rounded-lg border border-line bg-ink2 px-2.5 py-1.5 text-xs text-mut outline-none focus:border-lime/60"
            aria-label="Filter by age"
          >
            <option value="all">All ages</option>
            {AGE_GROUPS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label}
              </option>
            ))}
          </select>
          <select
            value={homeAccent}
            onChange={(e) => setHomeAccent(e.target.value)}
            className="min-w-0 max-w-full rounded-lg border border-line bg-ink2 px-2.5 py-1.5 text-xs text-mut outline-none focus:border-lime/60"
            aria-label="Filter by home accent"
          >
            <option value="all">All home accents</option>
            {accents.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
          {hasFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs text-mut2 underline-offset-2 transition hover:text-white hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto py-4">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line px-4 py-12 text-center text-sm text-mut">
            <span>No voice matches these filters.</span>
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-full border border-line bg-panel px-3.5 py-1.5 text-xs text-white transition hover:border-lime/50 hover:text-lime"
            >
              Clear all filters
            </button>
          </div>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((v) => {
              const selected = v.id === selectedId;
              const playing = v.id === previewingId;
              const loading = v.id === previewBusyId;
              const fav = favorites.includes(v.id);
              const inCompare = compareIds.includes(v.id);
              const compareFull = compareIds.length >= 3 && !inCompare;
              return (
                <div
                  key={v.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelect(v.id)}
                  onKeyDown={(e) => {
                    if (e.target !== e.currentTarget) return;
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelect(v.id);
                    }
                  }}
                  className={`group relative flex cursor-pointer flex-col gap-2.5 rounded-2xl border p-3.5 text-left transition ${
                    selected
                      ? 'border-lime/70 bg-[#171b10] shadow-[0_0_0_1px_rgba(216,255,60,0.25)]'
                      : inCompare
                        ? 'border-lime/40 bg-panel2'
                        : 'border-line bg-panel hover:border-line2 hover:bg-panel2'
                  }`}
                >
                  <div className="absolute right-2 top-2 z-10 flex items-center gap-0.5">
                    {onToggleFavorite && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavorite(v.id);
                        }}
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition ${
                          fav ? 'text-pink hover:bg-pink/10' : 'text-mut2 hover:bg-panel3 hover:text-white'
                        }`}
                        aria-label={fav ? `Remove ${v.name} from favorites` : `Add ${v.name} to favorites`}
                        aria-pressed={fav}
                        title={fav ? 'Remove from favorites' : 'Add to favorites'}
                      >
                        <Heart className={`h-3.5 w-3.5 ${fav ? 'fill-pink' : ''}`} />
                      </button>
                    )}
                    {onToggleCompare && (
                      <button
                        type="button"
                        disabled={compareFull}
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleCompare(v.id);
                        }}
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition disabled:cursor-not-allowed disabled:opacity-30 ${
                          inCompare ? 'bg-lime text-ink' : 'text-mut2 hover:bg-panel3 hover:text-white'
                        }`}
                        aria-label={inCompare ? `Remove ${v.name} from comparison` : `Add ${v.name} to comparison`}
                        aria-pressed={inCompare}
                        title={inCompare ? 'Remove from comparison' : compareFull ? 'You can compare up to 3 voices' : 'Add to comparison'}
                      >
                        <GitCompareArrows className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-start gap-3">
                    <VoiceAvatar name={v.name} size="md" />
                    <div className="min-w-0 flex-1 pr-14">
                      <div className="flex items-center gap-1.5">
                        <span className="font-grotesk text-[15px] font-semibold leading-snug text-white">{v.name}</span>
                        {selected && <Check className="h-4 w-4 shrink-0 text-lime" />}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[11px]">
                        <span className={genderColor(v.gender)}>{genderLabel(v.gender)}</span>
                        <span className="text-mut2">·</span>
                        <span className="text-mut">{v.age}</span>
                        <span className="text-mut2">·</span>
                        <span className="text-mut">{v.home.accent}</span>
                      </div>
                    </div>
                  </div>

                  <p className="line-clamp-3 text-xs leading-relaxed text-mut">{v.description}</p>

                  <div className="flex flex-wrap gap-1">
                    {(v.tags || []).slice(0, 4).map((p) => (
                      <span key={p} className="rounded-md bg-panel3 px-1.5 py-0.5 text-[10px] text-mut">
                        {p}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5 rounded-lg border border-line/70 bg-ink2/60 px-2 py-1.5 text-[11px] text-mut">
                    <Mic className="h-3 w-3 shrink-0 text-lime" />
                    <span className="min-w-0 leading-snug">
                      Real speaker: <span className="text-white">{v.speaker.name}</span> · {v.accentLabel}
                    </span>
                  </div>

                  <div className="mt-auto flex items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPreview(v);
                      }}
                      className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition ${
                        playing
                          ? 'border-lime bg-lime text-ink'
                          : 'border-line bg-ink2 text-white hover:border-lime/50 hover:text-lime'
                      }`}
                      aria-label={`Preview ${v.name}`}
                    >
                      {loading ? (
                        <span className="h-3 w-3 animate-spin rounded-full border-2 border-mut border-t-transparent" />
                      ) : playing ? (
                        <Square className="h-3 w-3" />
                      ) : (
                        <Play className="h-3 w-3" />
                      )}
                      {loading ? 'Loading' : playing ? 'Stop' : 'Preview'}
                    </button>
                    {autoClose ? (
                      <span className="ml-auto text-xs text-mut2 group-hover:text-mut">Click to use</span>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelect(v.id);
                        }}
                        className={`ml-auto inline-flex h-8 items-center rounded-lg px-3 text-xs font-semibold transition ${
                          selected ? 'bg-lime text-ink' : 'bg-panel3 text-white hover:bg-lime hover:text-ink'
                        }`}
                      >
                        {selected ? 'Selected' : 'Use voice'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {onToggleCompare && compareIds.length > 0 && (
        <div className="sticky bottom-0 z-20 mt-1 flex items-center gap-2 rounded-xl border border-lime/30 bg-ink2/95 px-3 py-2.5 shadow-[0_-12px_30px_rgba(0,0,0,0.55)] backdrop-blur">
          <GitCompareArrows className="h-4 w-4 shrink-0 text-lime" />
          <span className="min-w-0 flex-1 truncate text-xs text-mut">
            <span className="font-semibold text-white">{compareIds.length}/3</span> voices selected for comparison
          </span>
          {onClearCompare && (
            <button
              type="button"
              onClick={onClearCompare}
              className="rounded-lg border border-line px-2.5 py-1.5 text-xs text-mut transition hover:text-white"
            >
              Clear
            </button>
          )}
          {onOpenCompare && (
            <button
              type="button"
              onClick={onOpenCompare}
              disabled={compareIds.length < 2}
              className="rounded-lg bg-lime px-3 py-1.5 text-xs font-semibold text-ink transition hover:bg-lime2 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Compare now
            </button>
          )}
        </div>
      )}
    </div>
  );
}
