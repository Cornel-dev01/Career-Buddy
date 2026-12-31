import React, { Suspense, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Flame,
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
import { DISCOVERY_STEP1_LIMITS } from '../discoveryLimits';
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
  voiceNotes: Record<string, VoiceNoteClip[]>;
  setVoiceNotes: (v: Record<string, VoiceNoteClip[]>) => void;
  onFinishStep1: () => void;
}

const CHECKPOINTS: { id: CheckpointId; code: string; label: string }[] = [
  { id: 1, code: '01', label: 'Wingman Fuel' },
  { id: 2, code: '02', label: 'Lift vs Drag' },
  { id: 3, code: '03', label: 'Sky-High Dream' },
  { id: 4, code: '04', label: 'Flight Crew' },
];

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
  const { ecr, rewards, introStage, awardMomentumTask } = useMockStore();
  const [checkpoint, setCheckpoint] = useState<CheckpointId>(1);
  const [boostKey, setBoostKey] = useState(0);
  const [farFetchedLevel, setFarFetchedLevel] = useState(6);

  const [hobbyInput, setHobbyInput] = useState('');
  const [subjectInput, setSubjectInput] = useState('');
  const [creatorName, setCreatorName] = useState('');
  const [creatorWhy, setCreatorWhy] = useState('');
  const [isFinishing, setIsFinishing] = useState(false);

  const totalSubjects = lovedSubjects.length + hatedSubjects.length;
  const hasMinSubjects = totalSubjects >= DISCOVERY_STEP1_LIMITS.minSubjects;
  const atMaxSubjects = totalSubjects >= DISCOVERY_STEP1_LIMITS.maxSubjects;
  const subjectsRemaining = Math.max(
    0,
    DISCOVERY_STEP1_LIMITS.minSubjects - totalSubjects
  );
  const atMaxHobbies = hobbies.length >= DISCOVERY_STEP1_LIMITS.maxHobbies;
  const atMaxRoleModels =
    roleModels.length >= DISCOVERY_STEP1_LIMITS.maxRoleModels;

  const trimmedSubjectLower = subjectInput.trim().toLowerCase();
  const isMovingExistingSubject =
    trimmedSubjectLower.length > 0 &&
    (lovedSubjects.some((s) => s.toLowerCase() === trimmedSubjectLower) ||
      hatedSubjects.some((s) => s.toLowerCase() === trimmedSubjectLower));
  const blockNewSubjectAdd = atMaxSubjects && !isMovingExistingSubject;

  const completedCount =
    (hobbies.length > 0 ? 1 : 0) +
    (hasMinSubjects ? 1 : 0) +
    (farFetchedDreams.trim().length > 0 ? 1 : 0) +
    (roleModels.length > 0 ? 1 : 0);
  const allCompleted = completedCount === 4;

  const triggerBoost = () => setBoostKey((k) => k + 1);

  const goToCheckpoint = (next: CheckpointId) => {
    setCheckpoint(next);
    triggerBoost();
  };

  const addHobby = (val: string) => {
    const clean = val.trim();
    if (!clean || atMaxHobbies) return;
    const exists = hobbies.some((h) => h.toLowerCase() === clean.toLowerCase());
    if (!exists) {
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
    const lower = clean.toLowerCase();
    const inLove = lovedSubjects.some((s) => s.toLowerCase() === lower);
    const inDrain = hatedSubjects.some((s) => s.toLowerCase() === lower);
    const isExisting = inLove || inDrain;

    // Enforce max 8 subjects total; allow moving an existing subject between Love and Drain
    if (!isExisting && atMaxSubjects) return;

    let nextLoved = lovedSubjects;
    let nextHated = hatedSubjects;

    if (kind === 'love') {
      if (!inLove) {
        nextLoved = [...lovedSubjects, clean];
        setLovedSubjects(nextLoved);
      }
      if (inDrain) {
        nextHated = hatedSubjects.filter((s) => s.toLowerCase() !== lower);
        setHatedSubjects(nextHated);
      }
    } else {
      if (!inDrain) {
        nextHated = [...hatedSubjects, clean];
        setHatedSubjects(nextHated);
      }
      if (inLove) {
        nextLoved = lovedSubjects.filter((s) => s.toLowerCase() !== lower);
        setLovedSubjects(nextLoved);
      }
    }

    const nextTotal = nextLoved.length + nextHated.length;
    triggerBoost();
    if (nextTotal >= DISCOVERY_STEP1_LIMITS.minSubjects) {
      awardMomentumTask(
        'discovery:subjects',
        DISCOVERY_CARD_POINTS.subjects,
        'Bay 2 · Love vs Drag'
      );
    }
    setSubjectInput('');
  };

  const addCreator = () => {
    const name = creatorName.trim();
    if (!name || atMaxRoleModels) return;
    const exists = roleModels.some(
      (rm) => rm.name.toLowerCase() === name.toLowerCase()
    );
    if (exists) {
      setCreatorName('');
      setCreatorWhy('');
      return;
    }
    setRoleModels([
      ...roleModels,
      {
        name,
        field: 'Inspiration',
        whyAdmired: creatorWhy.trim(),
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

  const addVoiceClip = (key: string, clip: VoiceNoteClip) => {
    const existing = voiceNotes[key] ?? [];
    if (existing.length >= 4) return;
    setVoiceNotes({ ...voiceNotes, [key]: [...existing, clip] });
    triggerBoost();
  };

  const deleteVoiceClip = (key: string, index: number) => {
    const existing = voiceNotes[key] ?? [];
    const updated = existing.filter((_, i) => i !== index);
    const next = { ...voiceNotes };
    if (updated.length === 0) delete next[key];
    else next[key] = updated;
    setVoiceNotes(next);
  };

  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-lg">
      {/* Dedicated 3D Great Horned Owl Valley Viewport or Adaptive 2D Story Tree */}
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
              Spreading your Owl&apos;s wings...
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
            owlAppearance={ecr.learner.owlAppearance}
            equippedCosmetic={rewards.equippedCosmetic}
            reducedMotion={rewards.reducedMotion3D}
            introZoomState={introStage === 'loading' ? 'hold' : 'play'}
            className={rewards.reducedMotion3D ? 'w-full' : 'h-full w-full'}
          />
        </Suspense>

        {/* Minimalist Curved Translucent Flight Telemetry Arcs (3D mode only) */}
        {!rewards.reducedMotion3D && (
          <>
            <svg
              viewBox="0 0 90 260"
              className="pointer-events-none absolute top-1/2 left-3 z-10 hidden h-56 w-20 -translate-y-1/2 opacity-75 sm:block"
              aria-hidden="true"
            >
              <path
                d="M 52 14 Q 18 130 52 246"
                fill="none"
                stroke="rgba(255,255,255,0.58)"
                strokeWidth="1.5"
                strokeDasharray="3 6"
              />
              {[42, 86, 130, 174, 218].map((y, idx) => (
                <g key={y}>
                  <line
                    x1={idx === 2 ? 22 : 30}
                    y1={y}
                    x2={idx === 2 ? 42 : 38}
                    y2={y}
                    stroke="rgba(255,255,255,0.85)"
                    strokeWidth={idx === 2 ? 2 : 1.2}
                  />
                  {(idx === 1 || idx === 2) && (
                    <text
                      x="2"
                      y={y + 4}
                      fontSize="10"
                      fontWeight="700"
                      fill="rgba(255,255,255,0.9)"
                    >
                      {idx === 1 ? '30' : '00'}
                    </text>
                  )}
                </g>
              ))}
            </svg>

            <svg
              viewBox="0 0 96 260"
              className="pointer-events-none absolute top-1/2 right-3 z-10 hidden h-56 w-20 -translate-y-1/2 opacity-75 sm:block"
              aria-hidden="true"
            >
              <path
                d="M 44 14 Q 78 130 44 246"
                fill="none"
                stroke="rgba(255,255,255,0.58)"
                strokeWidth="1.5"
                strokeDasharray="3 6"
              />
              {[46, 88, 130, 172, 214].map((y, idx) => (
                <g key={y}>
                  <line
                    x1={idx === 2 ? 52 : 56}
                    y1={y}
                    x2={idx === 2 ? 74 : 66}
                    y2={y}
                    stroke="rgba(255,255,255,0.85)"
                    strokeWidth={idx === 2 ? 2 : 1.2}
                  />
                  <text
                    x="74"
                    y={y + 3.5}
                    fontSize={idx === 2 ? '11' : '9'}
                    fontWeight="700"
                    fill={idx === 2 ? '#fef08a' : 'rgba(255,255,255,0.88)'}
                  >
                    {idx === 2
                      ? `${180 + completedCount * 20 + (checkpoint === 3 ? farFetchedLevel * 3 : 0)}`
                      : idx === 0
                      ? '460'
                      : idx === 1
                      ? '320'
                      : idx === 3
                      ? '140'
                      : '080'}
                  </text>
                </g>
              ))}
            </svg>
          </>
        )}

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
        </div>

        {!rewards.reducedMotion3D && (
          <span className="pointer-events-none absolute bottom-3 right-4 z-10 rounded-full bg-slate-900/55 px-3 py-1 font-game text-[10px] font-semibold uppercase tracking-wider text-white/90 backdrop-blur-xs">
            Drag to orbit owl
          </span>
        )}

        {isFinishing && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-slate-950/30 p-4 backdrop-blur-[2px]">
            <div className="pointer-events-auto flex max-w-md flex-col items-center gap-2.5 rounded-2xl border border-amber-300/80 bg-slate-900/92 px-6 py-5 text-center text-white shadow-2xl">
              <span className="inline-flex items-center gap-2 font-game text-sm font-bold uppercase tracking-wider text-amber-300">
                <Sparkles className="h-4 w-4" />
                Step 1 Complete · Soaring Milestone!
              </span>
              <p className="text-xs leading-relaxed text-slate-200">
                Awesome job mapping your sparks, subjects, dream, and crew! Take your time reading or editing—click below whenever you&apos;re ready for your Headspace Check.
              </p>
              <div className="mt-1.5 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsFinishing(false)}
                  className="rounded-full border border-white/25 bg-white/10 px-4 py-1.5 font-game text-[11px] font-bold text-white transition hover:bg-white/20"
                >
                  Keep Editing
                </button>
                <button
                  type="button"
                  onClick={onFinishStep1}
                  className="rounded-full bg-amber-400 px-4 py-1.5 font-game text-[11px] font-bold text-slate-950 transition hover:bg-amber-300"
                >
                  Continue now →
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Clean Question Panel Docked Below Stage */}
      <div className="border-t border-slate-200/80 bg-white p-5 text-slate-900 sm:p-6">
        {/* BAY 1: HOBBIES */}
        {checkpoint === 1 && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="inline-flex items-center gap-1.5 font-game text-[11px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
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
                    className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-900 dark:border-teal-500/40 dark:bg-teal-500/15 dark:text-teal-100"
                  >
                    {h}
                    <button
                      type="button"
                      onClick={() => setHobbies(hobbies.filter((item) => item !== h))}
                      aria-label={`Remove ${h}`}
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
                  addHobby(hobbyInput);
                }}
                className="flex min-w-0 basis-full items-center gap-2 rounded-full border border-slate-300 bg-white px-3.5 py-1.5 focus-within:border-teal-600 sm:min-w-[240px] sm:basis-0 sm:flex-1 sm:px-4"
              >
                <input
                  type="text"
                  value={hobbyInput}
                  disabled={atMaxHobbies}
                  onChange={(e) => setHobbyInput(e.target.value)}
                  placeholder="Type anything you love doing..."
                  className="min-w-0 w-full bg-transparent text-sm text-slate-900 placeholder-slate-400 outline-none disabled:cursor-not-allowed disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={atMaxHobbies || !hobbyInput.trim()}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full bg-teal-700 px-3.5 py-1.5 font-game text-xs font-bold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
              </form>

              <VoiceNoteButton
                clips={voiceNotes.hobbies ?? []}
                maxClips={4}
                onAddClip={(c) => addVoiceClip('hobbies', c)}
                onDeleteClip={(idx) => deleteVoiceClip('hobbies', idx)}
                onTranscript={(txt) => addHobby(txt)}
              />
            </div>
          </div>
        )}

        {/* BAY 2: SUBJECTS LOVE VS DRAIN */}
        {checkpoint === 2 && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <span className="inline-flex items-center gap-1.5 font-game text-[11px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                  <Zap className="h-3.5 w-3.5" />
                  Flight 02 · Lift vs. Drag
                </span>
                <h2 className="font-display text-lg font-extrabold text-slate-900 sm:text-xl">
                  Subjects you love vs. subjects that drain you
                </h2>
              </div>
              <span
                className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 font-game text-[11px] font-bold ${
                  !hasMinSubjects
                    ? 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200'
                    : atMaxSubjects
                    ? 'border-teal-300 bg-teal-50 text-teal-800 dark:border-teal-500/40 dark:bg-teal-500/15 dark:text-teal-200'
                    : 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-200'
                }`}
              >
                {!hasMinSubjects
                  ? `${totalSubjects}/${DISCOVERY_STEP1_LIMITS.minSubjects}–${DISCOVERY_STEP1_LIMITS.maxSubjects} subjects · Add ${subjectsRemaining} more`
                  : atMaxSubjects
                  ? `${totalSubjects}/${DISCOVERY_STEP1_LIMITS.maxSubjects} subjects · Max reached`
                  : `${totalSubjects}/${DISCOVERY_STEP1_LIMITS.maxSubjects} subjects · Ready!`}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex min-w-0 basis-full flex-wrap items-center gap-2 rounded-2xl border border-slate-300 bg-white px-3.5 py-2 sm:min-w-[240px] sm:basis-0 sm:flex-1 sm:rounded-full sm:px-4 sm:py-1.5">
                <input
                  type="text"
                  value={subjectInput}
                  onChange={(e) => setSubjectInput(e.target.value)}
                  placeholder={
                    atMaxSubjects
                      ? 'Max 8 subjects reached — remove one to swap'
                      : 'Type any school subject (add 6–8 total)...'
                  }
                  className="min-w-0 basis-full bg-transparent text-sm text-slate-900 placeholder-slate-400 outline-none min-[420px]:basis-0 min-[420px]:flex-1"
                />
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    disabled={blockNewSubjectAdd || !subjectInput.trim()}
                    onClick={() => addSubject(subjectInput, 'love')}
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 font-game text-xs font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <ThumbsUp className="h-3 w-3" /> Love
                  </button>
                  <button
                    type="button"
                    disabled={blockNewSubjectAdd || !subjectInput.trim()}
                    onClick={() => addSubject(subjectInput, 'drain')}
                    className="inline-flex items-center gap-1 rounded-full bg-amber-600 px-3 py-1 font-game text-xs font-bold text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <ThumbsDown className="h-3 w-3" /> Drain
                  </button>
                </div>
              </div>

              <VoiceNoteButton
                clips={voiceNotes.subjects ?? []}
                maxClips={4}
                onAddClip={(c) => addVoiceClip('subjects', c)}
                onDeleteClip={(idx) => deleteVoiceClip('subjects', idx)}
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
              <span className="inline-flex items-center gap-1.5 font-game text-[11px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                <Sparkles className="h-3.5 w-3.5" />
                Flight 03 · Sky-High Dream
              </span>
              <h2 className="font-display text-lg font-extrabold text-slate-900 sm:text-xl">
                What&apos;s a far-fetched dream you secretly have?
              </h2>
            </div>

            <textarea
              rows={2}
              maxLength={DISCOVERY_STEP1_LIMITS.maxDreamChars}
              value={farFetchedDreams}
              onChange={(e) =>
                setFarFetchedDreams(
                  e.target.value.slice(0, DISCOVERY_STEP1_LIMITS.maxDreamChars)
                )
              }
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
              placeholder="Write freely—no dream is too wild..."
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
                  className="max-w-[180px] flex-1 accent-teal-600"
                />
                <span>🔥</span>
                <span className="font-game text-teal-700 dark:text-teal-300">
                  {farFetchedLevel}/10 wild
                </span>
              </div>

              <VoiceNoteButton
                clips={voiceNotes.dreams ?? []}
                maxClips={4}
                onAddClip={(c) => addVoiceClip('dreams', c)}
                onDeleteClip={(idx) => deleteVoiceClip('dreams', idx)}
                onTranscript={(txt) => {
                  const combined = farFetchedDreams
                    ? `${farFetchedDreams} ${txt}`
                    : txt;
                  setFarFetchedDreams(
                    combined.slice(0, DISCOVERY_STEP1_LIMITS.maxDreamChars)
                  );
                }}
              />
            </div>
          </div>
        )}

        {/* BAY 4: INSPIRATIONS */}
        {checkpoint === 4 && (
          <div className="space-y-3">
            <div>
              <span className="inline-flex items-center gap-1.5 font-game text-[11px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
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
                    className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs text-teal-900 dark:border-teal-500/40 dark:bg-teal-500/15 dark:text-teal-100"
                  >
                    <strong>{rm.name}</strong>
                    <span className="text-teal-700 dark:text-teal-300">· {rm.whyAdmired}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setRoleModels(roleModels.filter((_, i) => i !== idx))
                      }
                      className="text-teal-600 hover:text-rose-600 dark:text-teal-300"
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
                disabled={atMaxRoleModels}
                onChange={(e) => setCreatorName(e.target.value)}
                placeholder="Name of someone who inspires you..."
                className="min-w-0 basis-full rounded-full border border-slate-300 bg-white px-4 py-2 text-xs text-slate-900 placeholder-slate-400 outline-none focus:border-teal-600 disabled:cursor-not-allowed disabled:opacity-50 sm:min-w-[160px] sm:basis-0 sm:flex-1"
              />
              <input
                type="text"
                value={creatorWhy}
                disabled={atMaxRoleModels}
                onChange={(e) => setCreatorWhy(e.target.value)}
                placeholder="Why do they inspire you?"
                className="min-w-0 basis-full rounded-full border border-slate-300 bg-white px-4 py-2 text-xs text-slate-900 placeholder-slate-400 outline-none focus:border-teal-600 disabled:cursor-not-allowed disabled:opacity-50 sm:min-w-[180px] sm:basis-0 sm:flex-1"
              />
              <button
                type="button"
                disabled={atMaxRoleModels || !creatorName.trim()}
                onClick={addCreator}
                className="inline-flex items-center gap-1 rounded-full bg-teal-600 px-4 py-2 font-game text-xs font-bold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
              <VoiceNoteButton
                clips={voiceNotes.roleModels ?? []}
                maxClips={4}
                onAddClip={(c) => addVoiceClip('roleModels', c)}
                onDeleteClip={(idx) => deleteVoiceClip('roleModels', idx)}
              />
            </div>
          </div>
        )}

        {/* Footer Navigation */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3">
          <button
            type="button"
            disabled={checkpoint === 1}
            onClick={() => goToCheckpoint((checkpoint - 1) as CheckpointId)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 py-2 font-game text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 sm:px-4"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </button>

          {checkpoint < 4 ? (
            <div className="flex flex-wrap items-center justify-end gap-2">
              {checkpoint === 2 && !hasMinSubjects && (
                <span className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                  Add {subjectsRemaining} more subject{subjectsRemaining === 1 ? '' : 's'} to continue
                </span>
              )}
              <button
                type="button"
                disabled={checkpoint === 2 && !hasMinSubjects}
                onClick={() => goToCheckpoint((checkpoint + 1) as CheckpointId)}
                className="inline-flex items-center gap-2 -skew-x-12 rounded-xl bg-teal-700 px-3.5 py-2 font-game text-[11px] font-bold uppercase tracking-wider text-white shadow transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-45 sm:px-5 sm:text-xs"
              >
                <span className="inline-flex skew-x-12 items-center gap-1.5 sm:gap-2">
                  Next Checkpoint
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </span>
              </button>
            </div>
          ) : !hasMinSubjects ? (
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => goToCheckpoint(2)}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3.5 py-2 font-game text-[11px] font-bold text-amber-900 transition hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200"
              >
                <span>
                  Complete 02 · Subjects ({totalSubjects}/{DISCOVERY_STEP1_LIMITS.minSubjects})
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </button>
              <button
                type="button"
                disabled
                className="inline-flex cursor-not-allowed items-center gap-2 -skew-x-12 rounded-xl bg-teal-600 px-3.5 py-2 font-game text-[11px] font-bold uppercase tracking-wider text-white opacity-45 shadow sm:px-5 sm:text-xs"
              >
                <span className="inline-flex skew-x-12 items-center gap-1.5 sm:gap-2">
                  Finish &amp; Headspace Check
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </span>
              </button>
            </div>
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
              className="inline-flex items-center gap-2 -skew-x-12 rounded-xl bg-teal-600 px-3.5 py-2 font-game text-[11px] font-bold uppercase tracking-wider text-white shadow transition hover:bg-teal-700 disabled:opacity-60 sm:px-5 sm:text-xs"
            >
              <span className="inline-flex skew-x-12 items-center gap-1.5 sm:gap-2">
                {isFinishing ? 'Launching Finale...' : 'Finish & Headspace Check'}
                <ArrowRight className="h-4 w-4 shrink-0" />
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
