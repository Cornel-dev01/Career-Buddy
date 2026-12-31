import React, { useState } from 'react';
import {
  HeartPulse,
  Sparkles,
  Check,
  Compass,
  Stars,
  PencilLine,
  BookOpen,
  UserCheck,
} from 'lucide-react';
import {
  DISCOVERY_CARD_POINTS,
  useMockStore,
} from '../../../shared/store/mockStore';
import { VoiceNoteClip } from '../../../shared/types/ecr';
import { EmotionalGauge } from './EmotionalGauge';
import { StreetStoryWizard } from './StreetStoryWizard';
import { EmotionalMappingWizard } from './EmotionalMappingWizard';
import { DISCOVERY_STEP1_LIMITS } from '../discoveryLimits';
import { RoomHintHotspot } from '../../onboarding';

type WizardStep = 1 | 2 | 3;

export const LearnerFirstContactWizard: React.FC = () => {
  const {
    ecr,
    rewards,
    aiDoctorSyncing,
    aiDoctorStatusMessage,
    awardMomentumTask,
    saveDiscoveryFirstContact,
    setActiveSection,
  } = useMockStore();
  const { intake, emotionalMapping, firstContactCompleted, aiDoctorGuidance } =
    ecr.discovery;

  const [step, setStep] = useState<WizardStep>(firstContactCompleted ? 3 : 1);
  const [isEditing, setIsEditing] = useState(false);
  const showSummaryOnly = firstContactCompleted && !isEditing;

  // Local draft state initialized from mockStore so learner can edit smoothly & commit on Step 3
  const [hobbies, setHobbies] = useState<string[]>(intake.hobbies);
  const [lovedSubjects, setLovedSubjects] = useState<string[]>(intake.favoriteSubjects);
  const [hatedSubjects, setHatedSubjects] = useState<string[]>(intake.challengingSubjects);
  const [farFetchedDreams, setFarFetchedDreams] = useState(intake.farFetchedDreams);
  const [preferredWorkStyle] = useState(intake.preferredWorkStyle);
  const [roleModels, setRoleModels] = useState(intake.roleModels);
  const [voiceNotes, setVoiceNotes] = useState<Record<string, VoiceNoteClip[]>>(
    intake.voiceNotes ?? {}
  );

  // Step 2 Emotional Mapping draft state
  const [selectedMood, setSelectedMood] = useState(emotionalMapping.selectedMood);
  const [anxietyLevel, setAnxietyLevel] = useState(emotionalMapping.anxietyLevel);
  const [confidenceLevel, setConfidenceLevel] = useState(emotionalMapping.confidenceLevel);
  const [clarityLevel, setClarityLevel] = useState(emotionalMapping.clarityLevel);
  const [recordedFears, setRecordedFears] = useState<string[]>(
    emotionalMapping.recordedFears
  );
  const [recordedHopes, setRecordedHopes] = useState<string[]>(
    emotionalMapping.recordedHopes
  );
  const [quote, setQuote] = useState(emotionalMapping.learnerCheckinQuote);
  const [fearVoiceNotes, setFearVoiceNotes] = useState<VoiceNoteClip[]>(
    emotionalMapping.voiceNotes?.fears ?? []
  );
  const [hopeVoiceNotes, setHopeVoiceNotes] = useState<VoiceNoteClip[]>(
    emotionalMapping.voiceNotes?.hopes ?? []
  );
  const [justSaved, setJustSaved] = useState(false);
  const [stepGuardNotice, setStepGuardNotice] = useState<string | null>(null);

  const totalSubjects = lovedSubjects.length + hatedSubjects.length;
  const hasMinSubjects = totalSubjects >= DISCOVERY_STEP1_LIMITS.minSubjects;

  const handleCompleteFirstContact = () => {
    saveDiscoveryFirstContact({
      intake: {
        hobbies,
        favoriteSubjects: lovedSubjects,
        challengingSubjects: hatedSubjects,
        farFetchedDreams,
        preferredWorkStyle,
        roleModels,
        voiceNotes,
      },
      emotionalMapping: {
        selectedMood,
        anxietyLevel,
        confidenceLevel,
        clarityLevel,
        recordedFears,
        recordedHopes,
        learnerCheckinQuote: quote,
        voiceNotes: {
          fears: fearVoiceNotes,
          hopes: hopeVoiceNotes,
        },
      },
    });
    setJustSaved(true);
    setIsEditing(false);
    setStep(3);
    window.setTimeout(() => setJustSaved(false), 3000);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <RoomHintHotspot
        hintId={rewards.reducedMotion3D ? 'discovery-2d' : 'discovery'}
        badge="Explorer tip"
        title="Share your story at your own pace"
        description={
          rewards.reducedMotion3D
            ? 'Tap through the simple steps below to add your hobbies and feelings—nothing here locks you in.'
            : 'Drag to orbit the 3D scene as you explore, then share your hobbies and feelings in your own words.'
        }
      />

      {/* Conversational Wizard Header */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 sm:gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800 sm:px-3 sm:py-1 sm:text-xs">
                <HeartPulse className="h-3.5 w-3.5" />
                Stage 1 · Discovery Consultation
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 sm:py-1 sm:text-xs">
                {showSummaryOnly ? 'Stage 1 Completed' : '“First Contact” Intake'}
              </span>
            </div>
            <h1 className="mt-2 font-display text-xl font-bold leading-tight text-slate-900 sm:text-2xl">
              {showSummaryOnly
                ? 'Your Discovery Story & Baseline Summary'
                : 'First Contact: Let’s Map Your Story & Headspace'}
            </h1>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-600 sm:text-sm">
              {showSummaryOnly
                ? `You’ve unlocked your career matches! Here is your saved snapshot for ${ecr.learner.companionName || "Dr Who's-Who"} — update it anytime if your interests or mood change.`
                : `Not a test, and nothing here locks you in. Share what makes you curious in your own words—so ${ecr.learner.companionName || "Dr Who's-Who"} · your AI Career Doctor can craft Zone 2 (Career Village) around the real you.`}
            </p>
          </div>

          {showSummaryOnly && (
            <button
              type="button"
              onClick={() => {
                setIsEditing(true);
                setStep(1);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200"
            >
              <PencilLine className="h-3.5 w-3.5" />
              Update My Story
            </button>
          )}

          {firstContactCompleted && isEditing && (
            <button
              type="button"
              onClick={() => {
                setIsEditing(false);
                setStep(3);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-800 transition hover:bg-teal-100"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Back to Summary
            </button>
          )}
        </div>

        {/* 3-Step Interactive Progress Bar (hidden in completed summary-only mode) */}
        {!showSummaryOnly && (
        <div className="mt-4 grid gap-2 sm:mt-5 sm:grid-cols-3 sm:gap-2.5">
          {(
            [
              { num: 1, title: 'Step 1 · Interests & Story', sub: 'Hobbies, subjects & wild dreams' },
              { num: 2, title: 'Step 2 · Emotional Mapping', sub: 'Mood, anxiety, confidence & fears' },
              { num: 3, title: 'Step 3 · Baseline Profile', sub: 'Your clinical summary card' },
            ] as { num: WizardStep; title: string; sub: string }[]
          ).map((item) => {
            const active = step === item.num;
            const completed = step > item.num || (item.num === 3 && firstContactCompleted);
            return (
              <button
                key={item.num}
                type="button"
                onClick={() => {
                  if (item.num > 1 && !hasMinSubjects) {
                    setStepGuardNotice(
                      `Add at least ${DISCOVERY_STEP1_LIMITS.minSubjects} school subjects (Love + Drain) in Step 1 before moving on (${totalSubjects}/${DISCOVERY_STEP1_LIMITS.minSubjects} added).`
                    );
                    return;
                  }
                  setStepGuardNotice(null);
                  setStep(item.num);
                }}
                className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition sm:gap-3 sm:p-3 ${
                  active
                    ? 'border-teal-500 bg-teal-50/80 ring-2 ring-teal-500/15'
                    : completed
                    ? 'border-emerald-200 bg-emerald-50/40 hover:bg-emerald-50'
                    : 'border-slate-200 bg-slate-50/70 hover:bg-white'
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                    active
                      ? 'bg-teal-700 text-white'
                      : completed
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {completed && !active ? <Check className="h-3.5 w-3.5" /> : item.num}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-slate-900">{item.title}</p>
                  <p className="truncate text-[11px] text-slate-500">{item.sub}</p>
                </div>
              </button>
            );
          })}
        </div>
        )}
        {!showSummaryOnly && stepGuardNotice && !hasMinSubjects && (
          <p
            role="status"
            className="mt-3 rounded-xl border border-amber-300/80 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200"
          >
            {stepGuardNotice}
          </p>
        )}
      </section>

      {/* STEP 1: INTERESTS & STORY (ANIME STREET RACING 3D) */}
      {!showSummaryOnly && step === 1 && (
        <StreetStoryWizard
          hobbies={hobbies}
          setHobbies={setHobbies}
          lovedSubjects={lovedSubjects}
          setLovedSubjects={setLovedSubjects}
          hatedSubjects={hatedSubjects}
          setHatedSubjects={setHatedSubjects}
          farFetchedDreams={farFetchedDreams}
          setFarFetchedDreams={setFarFetchedDreams}
          roleModels={roleModels}
          setRoleModels={setRoleModels}
          voiceNotes={voiceNotes}
          setVoiceNotes={setVoiceNotes}
          onFinishStep1={() => {
            if (!hasMinSubjects) {
              setStepGuardNotice(
                `Add at least ${DISCOVERY_STEP1_LIMITS.minSubjects} school subjects (Love + Drain) in Step 1 before moving on (${totalSubjects}/${DISCOVERY_STEP1_LIMITS.minSubjects} added).`
              );
              return;
            }
            setStepGuardNotice(null);
            setStep(2);
          }}
        />
      )}

      {/* STEP 2: EMOTIONAL MAPPING (3D MINDSCAPE ISLAND) */}
      {!showSummaryOnly && step === 2 && (
        <EmotionalMappingWizard
          selectedMood={selectedMood}
          setSelectedMood={setSelectedMood}
          anxietyLevel={anxietyLevel}
          setAnxietyLevel={setAnxietyLevel}
          confidenceLevel={confidenceLevel}
          setConfidenceLevel={setConfidenceLevel}
          clarityLevel={clarityLevel}
          setClarityLevel={setClarityLevel}
          recordedFears={recordedFears}
          setRecordedFears={setRecordedFears}
          recordedHopes={recordedHopes}
          setRecordedHopes={setRecordedHopes}
          quote={quote}
          setQuote={setQuote}
          fearVoiceNotes={fearVoiceNotes}
          setFearVoiceNotes={setFearVoiceNotes}
          hopeVoiceNotes={hopeVoiceNotes}
          setHopeVoiceNotes={setHopeVoiceNotes}
          onBackToStep1={() => setStep(1)}
          onCompleteStep2={() => {
            if (selectedMood) {
              awardMomentumTask(
                'discovery:mood',
                DISCOVERY_CARD_POINTS.mood,
                'Mood Card Check-In'
              );
            }
            awardMomentumTask(
              'discovery:gauges',
              DISCOVERY_CARD_POINTS.gauges,
              'Emotional Mapping Gauges'
            );
            if (recordedFears.length > 0) {
              awardMomentumTask(
                'discovery:fears',
                DISCOVERY_CARD_POINTS.fears,
                'Naming Career Fears'
              );
            }
            if (recordedHopes.length > 0 || quote.trim()) {
              awardMomentumTask(
                'discovery:hopes',
                DISCOVERY_CARD_POINTS.hopes,
                'Hopes & Aspirations'
              );
            }
            handleCompleteFirstContact();
          }}
        />
      )}

      {/* STEP 3: BASELINE LEARNER PROFILE SUMMARY */}
      {step === 3 && (
        <div className="space-y-5">
          {justSaved && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
              <Check className="h-4 w-4 text-emerald-700" />
              <span>
                First Contact saved to your Electronic Career Record and persisted to localStorage!
              </span>
            </div>
          )}

          {aiDoctorSyncing && (
            <div className="flex items-center gap-2.5 rounded-xl border border-teal-300 bg-teal-50 px-4 py-3 text-xs font-semibold text-teal-900">
              <Sparkles className="h-4 w-4 animate-pulse text-teal-600" />
              <span>
                {aiDoctorStatusMessage ||
                  "Dr Who's-Who · AI Career Doctor is analyzing your independent story..."}
              </span>
            </div>
          )}

          {aiDoctorGuidance && !aiDoctorSyncing && (
            <section className="rounded-2xl border border-teal-200 bg-teal-50/70 p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-600 px-3 py-1 font-game text-[11px] font-bold uppercase tracking-wider text-white">
                  <Sparkles className="h-3.5 w-3.5" />
                  {ecr.learner.companionName || "Dr Who's-Who"} · AI Career Doctor Guidance
                </span>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-teal-800 ring-1 ring-teal-200">
                  Zone 2 &amp; Support Unlocked!
                </span>
              </div>
              <h3 className="mt-2.5 font-display text-lg font-bold text-slate-900">
                {aiDoctorGuidance.headline}
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-700">
                {aiDoctorGuidance.message}
              </p>
              {aiDoctorGuidance.followUpPrompt && (
                <p className="mt-2.5 rounded-xl border border-teal-200/80 bg-white/80 px-3.5 py-2 text-xs font-medium text-teal-900">
                  {aiDoctorGuidance.followUpPrompt}
                </p>
              )}
            </section>
          )}

          <section className="overflow-hidden rounded-2xl border border-teal-200 bg-white shadow-xs">
            {/* Profile Banner */}
            <div className="border-b border-teal-100 bg-gradient-to-r from-teal-700 via-teal-600 to-cyan-600 p-6 text-white">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white/15 font-display text-lg font-bold backdrop-blur-xs">
                    {ecr.learner.avatarDataUrl ? (
                      <img
                        src={ecr.learner.avatarDataUrl}
                        alt={ecr.learner.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      ecr.learner.avatarInitials
                    )}
                  </div>
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold">
                      <Sparkles className="h-3 w-3" /> Zone 1 · Hero Origin Profile
                    </span>
                    <h2 className="mt-1 font-display text-xl font-bold sm:text-2xl">
                      {ecr.learner.name}
                    </h2>
                    <p className="text-xs text-teal-100">
                      {ecr.learner.grade}
                      {ecr.learner.school ? ` · ${ecr.learner.school}` : ''} · Mood:{' '}
                      {emotionalMapping.selectedMood || 'Not set yet'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-xs transition hover:bg-white/25"
                >
                  <PencilLine className="h-3.5 w-3.5" />
                  Edit First Contact Answers
                </button>
              </div>
            </div>

            {/* Profile Body */}
            <div className="space-y-6 p-6">
              {/* Emotional Baseline Gauges */}
              <div>
                <h3 className="font-display text-sm font-bold uppercase tracking-wider text-slate-400">
                  Emotional Baseline Snapshot
                </h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  <EmotionalGauge
                    label="Career Anxiety"
                    value={emotionalMapping.anxietyLevel}
                    tone="amber"
                    caption={
                      emotionalMapping.anxietyLevel >= 7
                        ? 'High pressure — gentle pacing'
                        : 'Manageable & improving'
                    }
                  />
                  <EmotionalGauge
                    label="Self-Confidence"
                    value={emotionalMapping.confidenceLevel}
                    tone="emerald"
                    caption="Growing through hands-on wins"
                  />
                  <EmotionalGauge
                    label="Direction Clarity"
                    value={emotionalMapping.clarityLevel}
                    tone="teal"
                    caption={`Mood: ${emotionalMapping.selectedMood || 'Not set yet'}`}
                  />
                </div>
              </div>

              {/* Strengths, Hobbies & Subject Affinities */}
              <div className="grid gap-5 lg:grid-cols-2">
                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                  <p className="flex items-center gap-1.5 font-display text-sm font-bold text-slate-900">
                    <UserCheck className="h-4 w-4 text-teal-700" />
                    Core Strengths &amp; Curiosity Signals
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {intake.hobbies.length > 0 ? (
                      intake.hobbies.map((h) => (
                        <span
                          key={h}
                          className="rounded-full border border-teal-200 bg-white px-2.5 py-1 text-xs font-medium text-teal-900"
                        >
                          {h}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-500">No hobbies added yet.</span>
                    )}
                  </div>
                  {intake.preferredWorkStyle && (
                    <p className="mt-3 text-xs text-slate-600">
                      <strong className="text-slate-800">Work Style:</strong>{' '}
                      {intake.preferredWorkStyle}
                    </p>
                  )}
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                  <p className="flex items-center gap-1.5 font-display text-sm font-bold text-slate-900">
                    <BookOpen className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                    Subject Affinities
                  </p>
                  <div className="mt-3 space-y-2.5 text-xs">
                    <div>
                      <span className="font-semibold text-emerald-800">Energizing / Loved:</span>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {intake.favoriteSubjects.length > 0 ? (
                          intake.favoriteSubjects.map((s) => (
                            <span
                              key={s}
                              className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-medium text-emerald-900"
                            >
                              {s}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-slate-500">None added yet</span>
                        )}
                      </div>
                    </div>
                    <div>
                      <span className="font-semibold text-amber-800">Draining / Challenging:</span>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {intake.challengingSubjects.length > 0 ? (
                          intake.challengingSubjects.map((s) => (
                            <span
                              key={s}
                              className="rounded-full bg-amber-100 px-2.5 py-0.5 font-medium text-amber-900"
                            >
                              {s}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-slate-500">None added yet</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Far-Fetched Dream Spotlight & Fears/Hopes */}
              <div className="grid gap-5 lg:grid-cols-2">
                <div className="rounded-2xl border border-teal-200/80 bg-teal-50/50 p-4 dark:border-teal-500/30 dark:bg-teal-500/10">
                  <p className="flex items-center gap-1.5 font-display text-sm font-bold text-teal-950 dark:text-teal-200">
                    <Stars className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                    Far-Fetched Dream North Star
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-teal-900 dark:text-teal-100">
                    {intake.farFetchedDreams
                      ? `“${intake.farFetchedDreams}”`
                      : 'No dream shared yet — add one anytime with Update My Story.'}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 text-xs">
                  <p className="font-display text-sm font-bold text-slate-900">
                    Named Fears &amp; Hopes
                  </p>
                  <p className="mt-2 text-slate-600">
                    <strong className="text-amber-800">Fears we&apos;ll pace around:</strong>{' '}
                    {emotionalMapping.recordedFears.join(' · ') || 'None listed'}
                  </p>
                  <p className="mt-1.5 text-slate-600">
                    <strong className="text-emerald-800">Hopes guiding us:</strong>{' '}
                    {emotionalMapping.recordedHopes.join(' · ') || 'None listed'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <p className="text-xs italic text-slate-500">
                  {emotionalMapping.learnerCheckinQuote
                    ? `“${emotionalMapping.learnerCheckinQuote}”`
                    : 'Your personal check-in reflection will appear here once saved.'}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveSection('diagnosis')}
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-teal-700"
                >
                  <Compass className="h-4 w-4" />
                  <span>Explore Stage 2: Diagnosis Reports</span>
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
