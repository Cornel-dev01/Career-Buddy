import React, { Suspense, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CloudFog,
  CloudRain,
  Compass,
  Plus,
  Sparkles,
  Stars,
  Sun,
  Volume2,
  Wind,
  X,
} from 'lucide-react';
import {
  DISCOVERY_CARD_POINTS,
  useMockStore,
} from '../../../shared/store/mockStore';
import {
  soundEngine,
  WeatherAmbienceType,
} from '../../../shared/utils/soundEngine';
import { VoiceNoteClip } from '../../../shared/types/ecr';
import { VoiceNoteButton } from './VoiceNoteButton';

const EmotionalMindscape3D = React.lazy(() =>
  import('../../../shared/components/three/EmotionalMindscape3D').then((m) => ({
    default: m.EmotionalMindscape3D,
  }))
);

type MindStageId = 1 | 2 | 3 | 4;

const MOOD_CARDS = [
  {
    id: 'Quietly Hopeful',
    title: 'Quietly Hopeful',
    weatherLabel: 'Golden Sunrise',
    subtitle: 'Still figuring things out, excited to see options.',
    icon: Sun,
    activeCard:
      'border-amber-500 bg-amber-50/90 ring-2 ring-amber-400/30 dark:border-amber-400 dark:bg-amber-500/15',
    hoverCard: 'hover:border-amber-400/70',
    iconActive: 'bg-amber-500 text-white shadow-sm',
    iconIdle:
      'bg-amber-100/90 text-amber-600 ring-1 ring-amber-200 dark:bg-amber-500/20 dark:text-amber-300 dark:ring-amber-500/30',
    badgeClass:
      'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200',
    pillDot: 'bg-amber-400',
  },
  {
    id: 'Curious but Overwhelmed',
    title: 'Curious & Busy',
    weatherLabel: 'Breezy Swirl',
    subtitle: 'Lots of ideas, just need help narrowing down.',
    icon: Wind,
    activeCard:
      'border-cyan-500 bg-cyan-50/90 ring-2 ring-cyan-400/30 dark:border-cyan-400 dark:bg-cyan-500/15',
    hoverCard: 'hover:border-cyan-400/70',
    iconActive: 'bg-cyan-500 text-white shadow-sm',
    iconIdle:
      'bg-cyan-100/90 text-cyan-700 ring-1 ring-cyan-200 dark:bg-cyan-500/20 dark:text-cyan-300 dark:ring-cyan-500/30',
    badgeClass:
      'bg-cyan-100 text-cyan-800 dark:bg-cyan-500/20 dark:text-cyan-200',
    pillDot: 'bg-cyan-400',
  },
  {
    id: 'Stressed by Comparison',
    title: 'Feeling Pressure',
    weatherLabel: 'Storm Front',
    subtitle: 'Everyone else seems decided and it feels heavy.',
    icon: CloudRain,
    activeCard:
      'border-indigo-500 bg-indigo-50/90 ring-2 ring-indigo-400/30 dark:border-indigo-400 dark:bg-indigo-500/15',
    hoverCard: 'hover:border-indigo-400/70',
    iconActive: 'bg-indigo-500 text-white shadow-sm',
    iconIdle:
      'bg-indigo-100/90 text-indigo-600 ring-1 ring-indigo-200 dark:bg-indigo-500/20 dark:text-indigo-300 dark:ring-indigo-500/30',
    badgeClass:
      'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200',
    pillDot: 'bg-indigo-400',
  },
  {
    id: 'Foggy & Uncertain',
    title: 'Foggy & Unsure',
    weatherLabel: 'Misty Fog',
    subtitle: 'Not sure where my strengths fit yet.',
    icon: CloudFog,
    activeCard:
      'border-violet-500 bg-violet-50/90 ring-2 ring-violet-400/30 dark:border-violet-400 dark:bg-violet-500/15',
    hoverCard: 'hover:border-violet-400/70',
    iconActive: 'bg-violet-500 text-white shadow-sm',
    iconIdle:
      'bg-violet-100/90 text-violet-600 ring-1 ring-violet-200 dark:bg-violet-500/20 dark:text-violet-300 dark:ring-violet-500/30',
    badgeClass:
      'bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-200',
    pillDot: 'bg-violet-400',
  },
  {
    id: 'Calm & Ready',
    title: 'Calm & Ready',
    weatherLabel: 'Clear Aurora',
    subtitle: 'Steady and open to testing possibilities.',
    icon: Stars,
    activeCard:
      'border-emerald-500 bg-emerald-50/90 ring-2 ring-emerald-400/30 dark:border-emerald-400 dark:bg-emerald-500/15',
    hoverCard: 'hover:border-emerald-400/70',
    iconActive: 'bg-emerald-500 text-white shadow-sm',
    iconIdle:
      'bg-emerald-100/90 text-emerald-600 ring-1 ring-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:ring-emerald-500/30',
    badgeClass:
      'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200',
    pillDot: 'bg-emerald-400',
  },
];

const MOOD_WEATHER_SOUND: Record<string, WeatherAmbienceType> = {
  'Curious but Overwhelmed': 'wind',
  'Stressed by Comparison': 'storm',
};

const STAGES: { id: MindStageId; code: string; label: string }[] = [
  { id: 1, code: '01', label: 'Mood Weather' },
  { id: 2, code: '02', label: 'Mind Dials' },
  { id: 3, code: '03', label: 'Storm Wisps' },
  { id: 4, code: '04', label: 'Hope Lanterns' },
];

interface EmotionalMappingWizardProps {
  selectedMood: string;
  setSelectedMood: (v: string) => void;
  anxietyLevel: number;
  setAnxietyLevel: (v: number) => void;
  confidenceLevel: number;
  setConfidenceLevel: (v: number) => void;
  clarityLevel: number;
  setClarityLevel: (v: number) => void;
  recordedFears: string[];
  setRecordedFears: (v: string[]) => void;
  recordedHopes: string[];
  setRecordedHopes: (v: string[]) => void;
  quote: string;
  setQuote: (v: string) => void;
  fearVoiceNotes: VoiceNoteClip[];
  setFearVoiceNotes: React.Dispatch<React.SetStateAction<VoiceNoteClip[]>>;
  hopeVoiceNotes: VoiceNoteClip[];
  setHopeVoiceNotes: React.Dispatch<React.SetStateAction<VoiceNoteClip[]>>;
  onBackToStep1: () => void;
  onCompleteStep2: () => void;
}

export const EmotionalMappingWizard: React.FC<EmotionalMappingWizardProps> = ({
  selectedMood,
  setSelectedMood,
  anxietyLevel,
  setAnxietyLevel,
  confidenceLevel,
  setConfidenceLevel,
  clarityLevel,
  setClarityLevel,
  recordedFears,
  setRecordedFears,
  recordedHopes,
  setRecordedHopes,
  quote,
  setQuote,
  fearVoiceNotes,
  setFearVoiceNotes,
  hopeVoiceNotes,
  setHopeVoiceNotes,
  onBackToStep1,
  onCompleteStep2,
}) => {
  const { rewards, awardMomentumTask } = useMockStore();
  const soundEnabled = rewards.soundEnabled ?? true;
  const [stage, setStage] = useState<MindStageId>(1);
  const [fearInput, setFearInput] = useState('');
  const [hopeInput, setHopeInput] = useState('');
  const [isFinishing, setIsFinishing] = useState(false);

  // Sync Breezy Swirl (wind) & Storm Front (rain + thunder) ambience strictly on sub-stage 1
  useEffect(() => {
    const weatherSound = MOOD_WEATHER_SOUND[selectedMood];
    if (stage === 1 && !isFinishing && soundEnabled && weatherSound) {
      soundEngine.startWeatherAmbience(weatherSound, true);
    } else {
      soundEngine.stopWeatherAmbience();
    }
  }, [stage, selectedMood, soundEnabled, isFinishing]);

  // Always stop weather ambience cleanly on unmount (Back to Step 1, Step 3, or route exit)
  useEffect(() => {
    return () => {
      soundEngine.stopWeatherAmbience(0.25);
    };
  }, []);

  useEffect(() => {
    if (!isFinishing) return;
    const timer = window.setTimeout(() => {
      onCompleteStep2();
    }, 2200);
    return () => window.clearTimeout(timer);
  }, [isFinishing, onCompleteStep2]);

  const addFear = (val: string) => {
    const clean = val.trim();
    if (!clean) return;
    if (!recordedFears.includes(clean)) {
      setRecordedFears([...recordedFears, clean]);
      awardMomentumTask(
        'discovery:fears',
        DISCOVERY_CARD_POINTS.fears,
        'Naming Career Fears'
      );
    }
    setFearInput('');
  };

  const addHope = (val: string) => {
    const clean = val.trim();
    if (!clean) return;
    if (!recordedHopes.includes(clean)) {
      setRecordedHopes([...recordedHopes, clean]);
      awardMomentumTask(
        'discovery:hopes',
        DISCOVERY_CARD_POINTS.hopes,
        'Hopes & Aspirations'
      );
    }
    setHopeInput('');
  };

  const activeMoodCard =
    MOOD_CARDS.find((m) => m.id === selectedMood) ?? null;

  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-lg">
      {/* Mindscape Island (3D) or Adaptive 2D Tree */}
      <div
        className={
          rewards.reducedMotion3D
            ? 'relative w-full'
            : 'relative h-[450px] w-full bg-slate-900 sm:h-[520px]'
        }
      >
        {/* Top Stage Pills */}
        <div
          className={
            rewards.reducedMotion3D
              ? 'flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-3.5 sm:px-5'
              : 'pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-wrap items-center justify-between gap-2 p-3.5 sm:px-5'
          }
        >
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
            {STAGES.map((st) => {
              const active = stage === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStage(st.id)}
                  className={`rounded-full px-3 py-1.5 font-game text-xs font-bold uppercase tracking-wider transition ${
                    active
                      ? 'bg-teal-600 text-white shadow-md'
                      : 'bg-white/85 text-slate-700 backdrop-blur-md hover:bg-white'
                  }`}
                >
                  {st.code} · {st.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Weather Pill + Orbit Hint Pill (wrapped safely so narrow screens never overlap) */}
        {!rewards.reducedMotion3D && (
          <div className="pointer-events-none absolute inset-x-3 bottom-3 z-10 flex flex-wrap items-center justify-between gap-1.5 sm:inset-x-4">
            {activeMoodCard ? (
              <span className="inline-flex items-center gap-2 rounded-full bg-slate-900/60 px-3 py-1 font-game text-[10px] font-semibold uppercase tracking-wider text-white/95 backdrop-blur-xs">
                <span className={`h-2 w-2 rounded-full ${activeMoodCard.pillDot}`} />
                {activeMoodCard.weatherLabel} · {activeMoodCard.title}
              </span>
            ) : (
              <span />
            )}
            <span className="rounded-full bg-slate-900/55 px-3 py-1 font-game text-[10px] font-semibold uppercase tracking-wider text-white/90 backdrop-blur-xs">
              Drag to orbit island
            </span>
          </div>
        )}

        <Suspense
          fallback={
            <div className="flex h-40 w-full items-center justify-center bg-[var(--cb-surface-alt)] font-game text-xs uppercase tracking-widest text-teal-600">
              Loading Mindscape Island...
            </div>
          }
        >
          <EmotionalMindscape3D
            selectedMood={selectedMood}
            anxietyLevel={anxietyLevel}
            confidenceLevel={confidenceLevel}
            clarityLevel={clarityLevel}
            fearsCount={recordedFears.length}
            hopesCount={recordedHopes.length}
            activeStage={stage}
            celebratingFinish={isFinishing}
            reducedMotion={rewards.reducedMotion3D}
            className={rewards.reducedMotion3D ? 'w-full' : 'h-full w-full'}
          />
        </Suspense>

        {/* Clear-Sky Finale Overlay */}
        {isFinishing && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-slate-950/20 backdrop-blur-[1px]">
            <div className="pointer-events-auto flex flex-col items-center gap-2 rounded-2xl border border-amber-300/80 bg-slate-900/90 px-6 py-4 text-center text-white shadow-2xl">
              <span className="inline-flex items-center gap-2 font-game text-sm font-bold uppercase tracking-wider text-amber-300">
                <Sparkles className="h-4 w-4" />
                Skies Cleared · Baseline Ready!
              </span>
              <p className="text-xs text-slate-300">
                Opening your personal Baseline Profile...
              </p>
              <button
                type="button"
                onClick={onCompleteStep2}
                className="mt-1 rounded-full bg-amber-400 px-3.5 py-1 font-game text-[11px] font-bold text-slate-950 transition hover:bg-amber-300"
              >
                Continue now →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Focused Single-Step Panel Below Stage */}
      <div className="border-t border-[var(--cb-border)] bg-[var(--cb-surface)] p-4 text-[var(--cb-text)] sm:p-6">
        {stage === 1 && (
          <div className="space-y-3">
            <div>
              <span className="font-game text-[11px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                01 · Today&apos;s Weather
              </span>
              <h2 className="font-display text-lg font-extrabold text-slate-900 sm:text-xl">
                Which mood matches how you feel about your future today?
              </h2>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
              {MOOD_CARDS.map((mood) => {
                const Icon = mood.icon;
                const active = selectedMood === mood.id;
                return (
                  <button
                    key={mood.id}
                    type="button"
                    onClick={() => {
                      setSelectedMood(mood.id);
                      const weatherSound = MOOD_WEATHER_SOUND[mood.id];
                      if (weatherSound && soundEnabled) {
                        soundEngine.startWeatherAmbience(weatherSound, true);
                      } else {
                        soundEngine.stopWeatherAmbience();
                      }
                      awardMomentumTask(
                        'discovery:mood',
                        DISCOVERY_CARD_POINTS.mood,
                        'Mood Card Check-In'
                      );
                    }}
                    className={`flex flex-col items-start rounded-2xl border p-3 text-left transition ${
                      active
                        ? mood.activeCard
                        : `border-[var(--cb-border)] bg-[var(--cb-surface-alt)] ${mood.hoverCard} hover:bg-[var(--cb-surface)]`
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-1.5">
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-xl transition ${
                          active ? mood.iconActive : mood.iconIdle
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${mood.badgeClass}`}
                      >
                        {active && soundEnabled && MOOD_WEATHER_SOUND[mood.id] && (
                          <Volume2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                        )}
                        {mood.weatherLabel}
                      </span>
                    </div>
                    <p className="mt-2.5 font-display text-xs font-bold text-slate-900 dark:text-white">
                      {mood.title}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug text-slate-600 dark:text-slate-300">
                      {mood.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>

            <input
              type="text"
              value={selectedMood}
              onChange={(e) => setSelectedMood(e.target.value)}
              placeholder="Or describe how you feel in your own words..."
              className="w-full rounded-full border border-slate-300 bg-white px-4 py-2 text-xs text-slate-900 placeholder-slate-400 outline-none focus:border-teal-600"
            />
          </div>
        )}

        {stage === 2 && (
          <div className="space-y-3">
            <div>
              <span className="font-game text-[11px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                {rewards.reducedMotion3D
                  ? '02 · Mindscape Dials (Watch your 2D Tree React!)'
                  : '02 · Mindscape Dials (Watch the 3D Island React!)'}
              </span>
              <h2 className="font-display text-lg font-extrabold text-slate-900 sm:text-xl">
                Adjust your weather, shield, and clarity beacon
              </h2>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">
                    Storm / Anxiety
                  </span>
                  <span className="font-game text-sm font-bold text-amber-800">
                    {anxietyLevel}/10
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={anxietyLevel}
                  onChange={(e) => {
                    setAnxietyLevel(Number(e.target.value));
                    awardMomentumTask(
                      'discovery:gauges',
                      DISCOVERY_CARD_POINTS.gauges,
                      'Emotional Mapping Gauges'
                    );
                  }}
                  className="mt-3 w-full accent-amber-600"
                />
                <div className="mt-1 flex justify-between text-[11px] text-slate-500">
                  <span>1 · Sunny</span>
                  <span>10 · Stormy</span>
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">
                    Shield / Confidence
                  </span>
                  <span className="font-game text-sm font-bold text-emerald-800">
                    {confidenceLevel}/10
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={confidenceLevel}
                  onChange={(e) => {
                    setConfidenceLevel(Number(e.target.value));
                    awardMomentumTask(
                      'discovery:gauges',
                      DISCOVERY_CARD_POINTS.gauges,
                      'Emotional Mapping Gauges'
                    );
                  }}
                  className="mt-3 w-full accent-emerald-600"
                />
                <div className="mt-1 flex justify-between text-[11px] text-slate-500">
                  <span>1 · Building</span>
                  <span>10 · Strong</span>
                </div>
              </div>

              <div className="rounded-2xl border border-teal-200 bg-teal-50/40 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">
                    Beacon / Clarity
                  </span>
                  <span className="font-game text-sm font-bold text-teal-800">
                    {clarityLevel}/10
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={clarityLevel}
                  onChange={(e) => {
                    setClarityLevel(Number(e.target.value));
                    awardMomentumTask(
                      'discovery:gauges',
                      DISCOVERY_CARD_POINTS.gauges,
                      'Emotional Mapping Gauges'
                    );
                  }}
                  className="mt-3 w-full accent-teal-700"
                />
                <div className="mt-1 flex justify-between text-[11px] text-slate-500">
                  <span>1 · Foggy</span>
                  <span>10 · Clear</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {stage === 3 && (
          <div className="space-y-3">
            <div>
              <span className="font-game text-[11px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                03 · Name the Storm
              </span>
              <h2 className="font-display text-lg font-extrabold text-slate-900 sm:text-xl">
                Any worries on your mind right now?
              </h2>
            </div>

            {recordedFears.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {recordedFears.map((fear, idx) => (
                  <span
                    key={`${fear}-${idx}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-teal-500 bg-teal-100 px-3 py-1 text-xs font-medium text-teal-950 dark:border-teal-400 dark:bg-teal-500/20 dark:text-teal-100"
                  >
                    {fear}
                    <button
                      type="button"
                      onClick={() =>
                        setRecordedFears(recordedFears.filter((_, i) => i !== idx))
                      }
                      aria-label={`Remove ${fear}`}
                      className="text-teal-700 hover:text-rose-600 dark:text-teal-300"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  addFear(fearInput);
                }}
                className="flex min-w-0 basis-full max-w-lg gap-2 sm:min-w-[240px] sm:basis-0 sm:flex-1"
              >
                <input
                  type="text"
                  value={fearInput}
                  onChange={(e) => setFearInput(e.target.value)}
                  placeholder="Write anything on your mind..."
                  className="min-w-0 flex-1 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs outline-none focus:border-teal-600"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-full bg-teal-600 px-4 py-2 font-game text-xs font-bold text-white transition hover:bg-teal-700"
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
              </form>

              <VoiceNoteButton
                clips={fearVoiceNotes}
                maxClips={4}
                onAddClip={(c) =>
                  setFearVoiceNotes((prev) => (prev.length < 4 ? [...prev, c] : prev))
                }
                onDeleteClip={(idx) =>
                  setFearVoiceNotes((prev) => prev.filter((_, i) => i !== idx))
                }
                onTranscript={(txt) => addFear(txt)}
              />
            </div>
          </div>
        )}

        {stage === 4 && (
          <div className="space-y-3">
            <div>
              <span className="font-game text-[11px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                04 · Light the Lanterns
              </span>
              <h2 className="font-display text-lg font-extrabold text-slate-900 sm:text-xl">
                Hopes &amp; a quick note to your future self
              </h2>
            </div>

            {recordedHopes.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {recordedHopes.map((hope, idx) => (
                  <span
                    key={`${hope}-${idx}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-teal-300/70 bg-teal-50 px-3 py-1 text-xs text-teal-900 dark:border-teal-500/40 dark:bg-teal-500/15 dark:text-teal-100"
                  >
                    {hope}
                    <button
                      type="button"
                      onClick={() =>
                        setRecordedHopes(recordedHopes.filter((_, i) => i !== idx))
                      }
                      aria-label="Remove hope"
                      className="text-teal-600 hover:text-rose-600 dark:text-teal-300"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  addHope(hopeInput);
                }}
                className="flex min-w-0 basis-full gap-2 sm:min-w-[240px] sm:basis-0 sm:flex-1"
              >
                <input
                  type="text"
                  value={hopeInput}
                  onChange={(e) => setHopeInput(e.target.value)}
                  placeholder="Add a hope (launches a golden firefly)..."
                  className="min-w-0 flex-1 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs outline-none focus:border-teal-600"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-full bg-teal-600 px-4 py-2 font-game text-xs font-bold text-white transition hover:bg-teal-700"
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
              </form>

              <VoiceNoteButton
                clips={hopeVoiceNotes}
                maxClips={4}
                onAddClip={(c) =>
                  setHopeVoiceNotes((prev) => (prev.length < 4 ? [...prev, c] : prev))
                }
                onDeleteClip={(idx) =>
                  setHopeVoiceNotes((prev) => prev.filter((_, i) => i !== idx))
                }
                onTranscript={(txt) => setQuote(quote ? `${quote} ${txt}` : txt)}
              />
            </div>

            <input
              type="text"
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
              placeholder="One sentence about how this feels right now..."
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs text-slate-900 outline-none focus:border-teal-600"
            />
          </div>
        )}

        {/* Footer Navigation */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3">
          <button
            type="button"
            onClick={() => {
              if (stage === 1) onBackToStep1();
              else setStage((stage - 1) as MindStageId);
            }}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 py-2 font-game text-xs font-bold text-slate-700 transition hover:bg-slate-50 sm:px-4"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {stage === 1 ? 'Back to Flight' : 'Back'}
          </button>

          {stage < 4 ? (
            <button
              type="button"
              onClick={() => setStage((stage + 1) as MindStageId)}
              className="inline-flex items-center gap-2 rounded-full bg-teal-600 px-4 py-2 font-game text-xs font-bold uppercase tracking-wider text-white shadow transition hover:bg-teal-700 sm:px-5"
            >
              <span>Next Step</span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </button>
          ) : (
            <button
              type="button"
              disabled={isFinishing}
              onClick={() => {
                soundEngine.levelUp(rewards.soundEnabled ?? true);
                setIsFinishing(true);
              }}
              className="inline-flex items-center gap-2 rounded-full bg-teal-600 px-4 py-2 font-game text-xs font-bold uppercase tracking-wider text-white shadow transition hover:bg-teal-700 disabled:opacity-60 sm:px-5"
            >
              <Compass className="h-4 w-4 shrink-0" />
              <span>{isFinishing ? 'Clearing Skies...' : 'Save & View Profile'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
