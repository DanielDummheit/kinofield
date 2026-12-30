import type { ReactNode } from 'react';
import { Activity, ChevronDown, Flame, Gauge, Lock, Pause, RotateCcw, Volume2 } from 'lucide-react';
import type { Emotion, Meta, Settings } from '../lib/types';
import { signed } from '../lib/format';

type Props = {
  settings: Settings;
  onChange: (patch: Partial<Settings>) => void;
  emotions: Emotion[];
  limits: Meta['sliderLimits'];
};

const LOCKED: { name: string; reason: string }[] = [
  { name: 'Stability', reason: 'Edge TTS has no stability setting. Kinovoice does not fake it.' },
  { name: 'Clarity', reason: 'Edge TTS has no clarity or enhancement control.' },
  { name: 'Similarity', reason: 'Needs voice cloning. Edge TTS cannot clone a voice.' },
  { name: 'Expressiveness', reason: 'No native expression styles. Emotion presets shape the delivery instead.' },
  { name: 'Voice depth', reason: 'No separate depth control. Use Pitch to make a voice deeper.' },
  { name: 'Breathiness', reason: 'Edge TTS has no breath control.' },
  { name: 'Roughness', reason: 'Edge TTS has no roughness control. Pick a raspy or husky voice instead.' },
  { name: 'Warmth', reason: 'Warmth comes from the chosen speaker. It cannot be adjusted in the engine.' },
  { name: 'Resonance', reason: 'Edge TTS has no formant or resonance control.' },
  { name: 'Articulation', reason: 'No articulation control. Use voice choice and speed instead.' },
  { name: 'Whisper intensity', reason: 'No real whisper mode. Use a soft voice with low loudness.' },
];

function Slider({
  label,
  icon,
  value,
  min,
  max,
  step,
  display,
  onChange,
}: {
  label: string;
  icon: ReactNode;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (n: number) => void;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <label className="block min-w-0">
      <span className="mb-2.5 flex items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 text-mut">
          {icon}
          {label}
        </span>
        <span className="rounded-md bg-panel3 px-1.5 py-0.5 font-grotesk text-[11px] text-white">{display}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="kv-range"
        style={{ ['--fill' as string]: `${pct}%` }}
        aria-label={label}
      />
    </label>
  );
}

export function StyleControls({ settings, onChange, emotions, limits }: Props) {
  const neutral = settings.emotion === 'neutral';
  const reset = () =>
    onChange({ rate: 0, pitch: 0, volume: 0, pauses: 0, emotion: 'neutral', intensity: 80 });

  return (
    <div className="mt-4 rounded-2xl border border-line bg-ink2/70 p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-grotesk text-xs font-semibold uppercase tracking-wider text-mut">Voice settings</span>
          <span className="rounded-full border border-lime/25 bg-lime/10 px-2 py-0.5 text-[10px] font-medium text-lime">
            5 style controls active
          </span>
          <span className="rounded-full border border-line bg-panel px-2 py-0.5 text-[10px] text-mut2">
            11 locked by engine
          </span>
        </div>
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-1 rounded-lg border border-line bg-panel px-2 py-1 text-[11px] text-mut transition hover:border-lime/50 hover:text-lime"
          title="Reset all delivery settings"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block min-w-0">
          <span className="mb-2.5 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 text-mut">
              <Flame className="h-3.5 w-3.5" />
              Emotion
            </span>
            {!neutral && (
              <span className="rounded-md bg-panel3 px-1.5 py-0.5 font-grotesk text-[11px] text-white">
                {emotions.find((e) => e.id === settings.emotion)?.label || settings.emotion}
              </span>
            )}
          </span>
          <select
            value={settings.emotion}
            onChange={(e) => onChange({ emotion: e.target.value })}
            className="w-full rounded-lg border border-line bg-ink2 px-3 py-2 text-sm text-white outline-none transition focus:border-lime/60"
            aria-label="Emotion"
          >
            {emotions.map((e) => (
              <option key={e.id} value={e.id}>
                {e.label}
              </option>
            ))}
          </select>
        </label>
        <Slider
          label="Emotional intensity"
          icon={<Flame className="h-3.5 w-3.5" />}
          value={settings.intensity}
          min={limits.intensity[0]}
          max={limits.intensity[1]}
          step={5}
          display={`${settings.intensity}%`}
          onChange={(n) => onChange({ intensity: n })}
        />
        <Slider
          label="Speed"
          icon={<Gauge className="h-3.5 w-3.5" />}
          value={settings.rate}
          min={limits.rate[0]}
          max={limits.rate[1]}
          step={5}
          display={signed(settings.rate, '%')}
          onChange={(n) => onChange({ rate: n })}
        />
        <Slider
          label="Pitch"
          icon={<Activity className="h-3.5 w-3.5" />}
          value={settings.pitch}
          min={limits.pitch[0]}
          max={limits.pitch[1]}
          step={1}
          display={signed(settings.pitch, ' Hz')}
          onChange={(n) => onChange({ pitch: n })}
        />
        <Slider
          label="Loudness"
          icon={<Volume2 className="h-3.5 w-3.5" />}
          value={settings.volume}
          min={limits.volume[0]}
          max={limits.volume[1]}
          step={5}
          display={signed(settings.volume, '%')}
          onChange={(n) => onChange({ volume: n })}
        />
        <Slider
          label="Pauses"
          icon={<Pause className="h-3.5 w-3.5" />}
          value={settings.pauses}
          min={limits.pauses[0]}
          max={limits.pauses[1]}
          step={10}
          display={settings.pauses === 0 ? 'Normal' : `+${Math.round(settings.pauses * 5)} ms`}
          onChange={(n) => onChange({ pauses: n })}
        />
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-mut2">
        Emotion presets change real speed, pitch, loudness and pauses. Edge TTS has no native emotion styles, so there is
        no real laughing, crying or whispering. Pauses split the text into sentences and add silence between them.
      </p>

      <details className="group mt-3 rounded-xl border border-line bg-panel/60">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5 text-xs text-mut transition hover:text-white">
          <span className="inline-flex items-center gap-2">
            <Lock className="h-3.5 w-3.5 text-mut2" />
            Locked controls — not supported by Edge TTS
            <span className="rounded-md bg-panel3 px-1.5 py-0.5 text-[10px] text-mut2">11</span>
          </span>
          <ChevronDown className="h-3.5 w-3.5 transition group-open:rotate-180" />
        </summary>
        <ul className="grid gap-x-4 gap-y-2 border-t border-line px-3 py-3 sm:grid-cols-2">
          {LOCKED.map((item) => (
            <li key={item.name} className="flex items-start gap-2 text-[11px] leading-relaxed">
              <Lock className="mt-0.5 h-3 w-3 shrink-0 text-mut2" />
              <span>
                <span className="font-medium text-mut">{item.name}</span>
                <span className="text-mut2"> — {item.reason}</span>
              </span>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
