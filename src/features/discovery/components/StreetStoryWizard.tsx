import React, { Suspense, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Flame,
  Lightbulb,
  Plus,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { VoiceNoteClip } from '../../../shared/types/ecr';
import {
  DISCOVERY_CARD_POINTS,
  useMockStore,
} from '../../../shared/store/mockStore';
import { soundEngine } from '../../../shared/utils/soundEngine';
import { VoiceNoteButton } from './VoiceNoteButton';

const StreetStoryWorld3D = React.lazy(() =>
  import('../../../shared/components/three/StreetStoryWorld3D').then((m) => ({
    default: m.StreetStoryWorld3D,
  }))
);

type CheckpointId = 1 | 2 | 3 | 4;

interface RoleModelDraft {
  name: string;
  field: string;
  whyAdmired: string;
}

interface StreetStoryWizardProps {
  hobbies: string[];
  setHobbies: (v: string[]) => void;
  lovedSubjects: string[];
  setLovedSubjects: (v: string[]) => void;
  hatedSubjects: string[];
  setHatedSubjects: (v: string[]) => void;
  farFetchedDreams: string;
  setFarFetchedDreams: (v: string) => void;
  roleModels: RoleModelDraft[];
  setRoleModels: (v: RoleModelDraft[]) => void;
  voiceNotes: Record<string, VoiceNoteClip>;
  setVoiceNotes: (v: Record<string, VoiceNoteClip>) => void;
  onFinishStep1: () => void;
}

const CHECKPOINTS: { id: CheckpointId; code: string; label: string }[] = [
  { id: 1, code: '01', label: 'Wingman Fuel' },
  { id: 2, code: '02', label: 'Lift vs Drag' },
  { id: 3, code: '03', label: 'Sky-High Dream' },
  { id: 4, code: '04', label: 'Flight Crew' },
];

const SPARK_HINTS: Record<CheckpointId, string[]> = {
  1: ['Customizing bikes or sneakers', 'Editing gaming/anime clips', 'Building gadgets or coding'],
  2: ['Mathematics', 'Visual Arts', 'Life Sciences'],
  3: [
    'Designing electric street cars or robotics',
    'Directing an anime studio or indie game',
    'Running a youth tech & design lab',
  ],
  4: ['Hayao Miyazaki (Storytelling)', 'MKBHD (Tech & Design)', 'A local mentor or coach'],
};

export const StreetStoryWizard: React.FC<StreetStoryWizardProps> = ({
  hobbies,
  setHobbies,
  lovedSubjects,
  setLovedSubjects,
  hatedSubjects,
  setHatedSubjects,
  farFetchedDreams,
  setFarFetchedDreams,
  roleModels,
  setRoleModels,
  voiceNotes,
  setVoiceNotes,
  onFinishStep1,
}) => {
  const { rewards, awardMomentumTask } = useMockStore();
  const [checkpoint, setCheckpoint] = useState<CheckpointId>(1);
  const [boostKey, setBoostKey] = useState(0);
  const [showSparks, setShowSparks] = useState(false);
  const [farFetchedLevel, setFarFetchedLevel] = useState(6);

  const [hobbyInput, setHobbyInput] = useState('');
  const [subjectInput, setSubjectInput] = useState('');
  const [creatorName, setCreatorName] = useState('');
  const [creatorWhy, setCreatorWhy] = useState('');
  const [isFinishing, setIsFinishing] = useState(false);

  useEffect(() => {
    if (!isFinishing) return;
    const timer = window.setTimeout(() => {
      onFinishStep1();
    }, 2400);
    return () => window.clearTimeout(timer);
  }, [isFinishing, onFinishStep1]);

  const completedCount =
    (hobbies.length > 0 ? 1 : 0) +
    (lovedSubjects.length > 0 || hatedSubjects.length > 0 ? 1 : 0) +
    (farFetchedDreams.trim().length > 0 ? 1 : 0) +
    (roleModels.length > 0 ? 1 : 0);
  const allCompleted = completedCount === 4;

  const triggerBoost = () => setBoostKey((k) => k + 1);

  const goToCheckpoint = (next: CheckpointId) => {
    setCheckpoint(next);
    setShowSparks(false);
    triggerBoost();
  };

  const addHobby = (val: string) => {
    const clean = val.trim();
    if (!clean) return;
    if (!hobbies.includes(clean)) {
      setHobbies([...hobbies, clean]);
      triggerBoost();
      awardMomentumTask(
        'discovery:hobbies',
        DISCOVERY_CARD_POINTS.hobbies,
        'Bay 1 · Rabbit Holes'
      );
    }
    setHobbyInput('');
  };

  const addSubject = (val: string, kind: 'love' | 'drain') => {
    const clean = val.trim();
    if (!clean) return;
    if (kind === 'love') {
      if (!lovedSubjects.includes(clean)) setLovedSubjects([...lovedSubjects, clean]);
      setHatedSubjects(hatedSubjects.filter((s) => s !== clean));
    } else {
      if (!hatedSubjects.includes(clean)) setHatedSubjects([...hatedSubjects, clean]);
      setLovedSubjects(lovedSubjects.filter((s) => s !== clean));
    }
    triggerBoost();
    awardMomentumTask(
      'discovery:subjects',
      DISCOVERY_CARD_POINTS.subjects,
      'Bay 2 · Love vs Drag'
    );
    setSubjectInput('');
  };

  const addCreator = () => {
    const name = creatorName.trim();
    if (!name) return;
    setRoleModels([
      ...roleModels,
      {
        name,
        field: 'Creator & Inspiration',
        whyAdmired: creatorWhy.trim() || 'Inspires my creative direction.',
      },
    ]);
    setCreatorName('');
    setCreatorWhy('');
    triggerBoost();
    awardMomentumTask(
      'discovery:roleModels',
      DISCOVERY_CARD_POINTS.roleModels,
      'Bay 4 · Inspirations'
    );
  };

  const saveVoiceClip = (key: string, clip: VoiceNoteClip) => {
    setVoiceNotes({ ...voiceNotes, [key]: clip });
    triggerBoost();
  };

  const deleteVoiceClip = (key: string) => {
    const next = { ...voiceNotes };
    delete next[key];
    setVoiceNotes(next);
  };

  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-lg">
      {/* Dedicated 3D Fighter Jet Viewport or Adaptive 2D Story Tree */}
      <div
        className={
          rewards.reducedMotion3D
            ? 'relative flex flex-col-reverse w-full'
            : 'relative h-[440px] w-full bg-sky-100 sm:h-[500px]'
        }
      >
        <Suspense
          fallback={
            <div className="flex h-40 w-full items-center justify-center bg-[var(--cb-surface-alt)] font-game text-xs uppercase tracking-widest text-teal-600">
              Launching Flight...
            </div>
          }
        >
          <StreetStoryWorld3D
            checkpoint={checkpoint}
            boostKey={boostKey}
            completedCount={completedCount}
            allCompleted={allCompleted}
            celebratingFinish={isFinishing}
            hobbies={hobbies}
            lovedSubjects={lovedSubjects}
            hatedSubjects={hatedSubjects}
            dreamText={farFetchedDreams}
            farFetchedLevel={farFetchedLevel}
            creators={roleModels.map((r) => r.name)}
            reducedMotion={rewards.reducedMotion3D}
            className={rewards.reducedMotion3D ? 'w-full' : 'h-full w-full'}
          />
        </Suspense>

        {/* Compact Checkpoint Pills */}
        <div
          className={
            rewards.reducedMotion3D
              ? 'flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-3.5 sm:px-5'
              : 'pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-wrap items-center justify-between gap-2 p-3.5 sm:px-5'
          }
        >
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
            {CHECKPOINTS.map((cp) => {
              const active = checkpoint === cp.id;
              return (
                <button
                  key={cp.id}
                  type="button"
                  onClick={() => goToCheckpoint(cp.id)}
                  className={`-skew-x-12 rounded-lg px-3 py-1.5 font-game text-xs font-bold uppercase tracking-wider transition ${
                    active
                      ? 'bg-teal-700 text-white shadow-md'
                      : 'bg-white/85 text-slate-700 backdrop-blur-md hover:bg-white'
                  }`}
                >
                  <span className="inline-block skew-x-12">
                    {cp.code} · {cp.label}
                  </span>
                </button>
              );
            })}
            {allCompleted && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-500/90 px-3 py-1 font-game text-xs font-bold uppercase tracking-wider text-white shadow">
                <Sparkles className="h-3.5 w-3.5" />
                Supersonic Complete!
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowSparks((s) => !s)}
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-white/90 px-3 py-1.5 font-game text-xs font-bold text-amber-800 shadow-xs backdrop-blur-md transition hover:bg-amber-50"
          >
            <Lightbulb className="h-3.5 w-3.5 text-amber-600" />
            <span>Need a Spark?</span>
          </button>
        </div>

        {!rewards.reducedMotion3D && (
          <span className="pointer-events-none absolute bottom-3 right-4 z-10 rounded-full bg-slate-900/55 px-3 py-1 font-game text-[10px] font-semibold uppercase tracking-wider text-white/90 backdrop-blur-xs">
            Drag to orbit jet
          </span>
        )}

        {isFinishing && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-slate-950/20 backdrop-blur-[1px]">
            <div className="pointer-events-auto flex flex-col items-center gap-2 rounded-2xl border border-amber-300/80 bg-slate-900/90 px-6 py-4 text-center text-white shadow-2xl">
              <span className="inline-flex items-center gap-2 font-game text-sm font-bold uppercase tracking-wider text-amber-300">
                <Sparkles className="h-4 w-4" />
                Step 1 Complete · Supersonic Milestone!
              </span>
              <p className="text-xs text-slate-300">
                Heading to Headspace Check...
              </p>
              <button
                type="button"
                onClick={onFinishStep1}
                className="mt-1 rounded-full bg-amber-400 px-3.5 py-1 font-game text-[11px] font-bold text-slate-950 transition hover:bg-amber-300"
              >
                Continue now →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Clean Question Panel Docked Below 3D Stage (Zero Overlap!) */}
      <div className="border-t border-slate-200/80 bg-white p-5 text-slate-900 sm:p-6">
        {showSparks && (
          <div className="mb-3 flex flex-wrap items-center gap-2 rounded-full border border-amber-200 bg-amber-50/90 px-3.5 py-1.5 text-xs">
            <span className="font-game text-[11px] font-bold uppercase text-amber-800">
              Sparks:
            </span>
            {SPARK_HINTS[checkpoint].map((hint) => (
              <button
                key={hint}
                type="button"
                onClick={() => {
                  if (checkpoint === 1) addHobby(hint);
                  else if (checkpoint === 2) setSubjectInput(hint);
                  else if (checkpoint === 3) setFarFetchedDreams(hint);
                  else if (checkpoint === 4) setCreatorName(hint);
                }}
                className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-amber-900 ring-1 ring-amber-200 transition hover:bg-amber-100"
              >
                + {hint}
              </button>
            ))}
          </div>
        )}

        {/* BAY 1: HOBBIES */}
        {checkpoint === 1 && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="inline-flex items-center gap-1.5 font-game text-[11px] font-bold uppercase tracking-wider text-rose-600">
                  <Flame className="h-3.5 w-3.5" />
                  Flight 01 · Wingman Fuel
                </span>
                <h2 className="font-display text-lg font-extrabold text-slate-900 sm:text-xl">
                  What hobbies or rabbit holes energize you?
                </h2>
              </div>
            </div>

            {hobbies.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {hobbies.map((h) => (
                  <span
                    key={h}
                    className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-900"
                  >
                    {h}
                    <button
                      type="button"
                      onClick={() => setHobbies(hobbies.filter((item) => item !== h))}
                      aria-label={`Remove ${h}`}
                      className="text-rose-500 hover:text-rose-800"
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
                  addHobby(hobbyInput);
                }}
                className="flex min-w-[240px] flex-1 items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-1.5 focus-within:border-teal-600"
              >
                <input
                  type="text"
                  value={hobbyInput}
                  onChange={(e) => setHobbyInput(e.target.value)}
                  placeholder="Type anything you love doing (e.g., Robotics, Sketching, Baking)..."
                  className="w-full bg-transparent text-sm text-slate-900 placeholder-slate-400 outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex shrink-0 items-center gap-1 rounded-full bg-teal-700 px-3.5 py-1.5 font-game text-xs font-bold text-white transition hover:bg-teal-800"
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
              </form>

              <VoiceNoteButton
                clip={voiceNotes.hobbies}
                onSaveClip={(c) => saveVoiceClip('hobbies', c)}
                onDeleteClip={() => deleteVoiceClip('hobbies')}
                onTranscript={(txt) => addHobby(txt)}
              />
            </div>
          </div>
        )}

        {/* BAY 2: SUBJECTS LOVE VS DRAIN */}
        {checkpoint === 2 && (
          <div className="space-y-3">
            <div>
              <span className="inline-flex items-center gap-1.5 font-game text-[11px] font-bold uppercase tracking-wider text-blue-600">
                <Zap className="h-3.5 w-3.5" />
                Flight 02 · Lift vs. Drag
              </span>
              <h2 className="font-display text-lg font-extrabold text-slate-900 sm:text-xl">
                Subjects you love vs. subjects that drain you
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex min-w-[240px] flex-1 flex-wrap items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-1.5">
                <input
                  type="text"
                  value={subjectInput}
                  onChange={(e) => setSubjectInput(e.target.value)}
                  placeholder="Type any school subject..."
                  className="min-w-[140px] flex-1 bg-transparent text-sm text-slate-900 placeholder-slate-400 outline-none"
                />
                <button
                  type="button"
                  onClick={() => addSubject(subjectInput, 'love')}
                  className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 font-game text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <ThumbsUp className="h-3 w-3" /> Love
                </button>
                <button
                  type="button"
                  onClick={() => addSubject(subjectInput, 'drain')}
                  className="inline-flex items-center gap-1 rounded-full bg-amber-600 px-3 py-1 font-game text-xs font-bold text-white hover:bg-amber-700"
                >
                  <ThumbsDown className="h-3 w-3" /> Drain
                </button>
              </div>

              <VoiceNoteButton
                clip={voiceNotes.subjects}
                onSaveClip={(c) => saveVoiceClip('subjects', c)}
                onDeleteClip={() => deleteVoiceClip('subjects')}
              />
            </div>

            <div className="flex flex-wrap gap-4 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-game font-bold text-emerald-700">LOVE:</span>
                {lovedSubjects.map((s) => (
                  <span
                    key={s}
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-medium text-emerald-800 ring-1 ring-emerald-200"
                  >
                    {s}
                    <button
                      type="button"
                      onClick={() => setLovedSubjects(lovedSubjects.filter((x) => x !== s))}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-game font-bold text-amber-700">DRAIN:</span>
                {hatedSubjects.map((s) => (
                  <span
                    key={s}
                    className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 font-medium text-amber-900 ring-1 ring-amber-200"
                  >
                    {s}
                    <button
                      type="button"
                      onClick={() => setHatedSubjects(hatedSubjects.filter((x) => x !== s))}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* BAY 3: FAR-FETCHED DREAMS */}
        {checkpoint === 3 && (
          <div className="space-y-3">
            <div>
              <span className="inline-flex items-center gap-1.5 font-game text-[11px] font-bold uppercase tracking-wider text-amber-600">
                <Sparkles className="h-3.5 w-3.5" />
                Flight 03 · Sky-High Dream
              </span>
              <h2 className="font-display text-lg font-extrabold text-slate-900 sm:text-xl">
                What&apos;s a far-fetched dream you secretly have?
              </h2>
            </div>

            <textarea
              rows={2}
              value={farFetchedDreams}
              onChange={(e) => setFarFetchedDreams(e.target.value)}
              onBlur={() => {
                if (farFetchedDreams.trim()) {
                  triggerBoost();
                  awardMomentumTask(
                    'discovery:dreams',
                    DISCOVERY_CARD_POINTS.dreams,
                    'Bay 3 · Far-Fetched Dreams'
                  );
                }
              }}
              placeholder="Write freely—your dream appears on the 3D sky-banner beside the jet..."
              className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-teal-600"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-1 items-center gap-2.5 text-xs font-semibold text-slate-700">
                <span>✈️</span>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={farFetchedLevel}
                  onChange={(e) => {
                    setFarFetchedLevel(Number(e.target.value));
                    triggerBoost();
                  }}
                  aria-label="How far-fetched is this dream"
                  className="max-w-[180px] flex-1 accent-amber-600"
                />
                <span>🔥</span>
                <span className="font-game text-amber-700">
                  {farFetchedLevel}/10 wild
                </span>
              </div>

              <VoiceNoteButton
                clip={voiceNotes.dreams}
                onSaveClip={(c) => saveVoiceClip('dreams', c)}
                onDeleteClip={() => deleteVoiceClip('dreams')}
                onTranscript={(txt) =>
                  setFarFetchedDreams(farFetchedDreams ? `${farFetchedDreams} ${txt}` : txt)
                }
              />
            </div>
          </div>
        )}

        {/* BAY 4: INSPIRATIONS */}
        {checkpoint === 4 && (
          <div className="space-y-3">
            <div>
              <span className="inline-flex items-center gap-1.5 font-game text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                <Users className="h-3.5 w-3.5" />
                Flight 04 · Flight Crew
              </span>
              <h2 className="font-display text-lg font-extrabold text-slate-900 sm:text-xl">
                People or Creators You Admire
              </h2>
            </div>

            {roleModels.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {roleModels.map((rm, idx) => (
                  <span
                    key={`${rm.name}-${idx}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs text-emerald-900"
                  >
                    <strong>{rm.name}</strong>
                    <span className="text-emerald-700">· {rm.whyAdmired}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setRoleModels(roleModels.filter((_, i) => i !== idx))
                      }
                      className="text-emerald-600 hover:text-rose-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={creatorName}
                onChange={(e) => setCreatorName(e.target.value)}
                placeholder="Name (e.g., YouTuber, athlete, mentor)..."
                className="min-w-[160px] flex-1 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs text-slate-900 placeholder-slate-400 outline-none focus:border-teal-600"
              />
              <input
                type="text"
                value={creatorWhy}
                onChange={(e) => setCreatorWhy(e.target.value)}
                placeholder="Why do they inspire you?"
                className="min-w-[180px] flex-1 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs text-slate-900 placeholder-slate-400 outline-none focus:border-teal-600"
              />
              <button
                type="button"
                onClick={addCreator}
                className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-4 py-2 font-game text-xs font-bold text-white transition hover:bg-emerald-700"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
              <VoiceNoteButton
                clip={voiceNotes.roleModels}
                onSaveClip={(c) => saveVoiceClip('roleModels', c)}
                onDeleteClip={() => deleteVoiceClip('roleModels')}
              />
            </div>
          </div>
        )}

        {/* Footer Navigation */}
        <div className="mt-4 flex items-center justify-between border-t border-slate-200/80 pt-3">
          <button
            type="button"
            disabled={checkpoint === 1}
            onClick={() => goToCheckpoint((checkpoint - 1) as CheckpointId)}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 py-2 font-game text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </button>

          {checkpoint < 4 ? (
            <button
              type="button"
              onClick={() => goToCheckpoint((checkpoint + 1) as CheckpointId)}
              className="inline-flex items-center gap-2 -skew-x-12 rounded-xl bg-teal-700 px-5 py-2 font-game text-xs font-bold uppercase tracking-wider text-white shadow transition hover:bg-teal-800"
            >
              <span className="inline-flex skew-x-12 items-center gap-2">
                Next Checkpoint
                <ArrowRight className="h-4 w-4" />
              </span>
            </button>
          ) : (
            <button
              type="button"
              disabled={isFinishing}
              onClick={() => {
                if (farFetchedDreams.trim()) {
                  awardMomentumTask(
                    'discovery:dreams',
                    DISCOVERY_CARD_POINTS.dreams,
                    'Flight 3 · Sky-High Dream'
                  );
                }
                soundEngine.levelUp(rewards.soundEnabled ?? true);
                setIsFinishing(true);
              }}
              className="inline-flex items-center gap-2 -skew-x-12 rounded-xl bg-emerald-600 px-5 py-2 font-game text-xs font-bold uppercase tracking-wider text-white shadow transition hover:bg-emerald-700 disabled:opacity-60"
            >
              <span className="inline-flex skew-x-12 items-center gap-2">
                {isFinishing ? 'Launching Finale...' : 'Finish & Headspace Check'}
                <ArrowRight className="h-4 w-4" />
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
