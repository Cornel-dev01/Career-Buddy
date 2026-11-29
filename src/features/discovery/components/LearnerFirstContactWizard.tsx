import React, { useState } from 'react';
import {
  HeartPulse,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Plus,
  X,
  Check,
  Compass,
  CloudRain,
  Sun,
  HelpCircle,
  Wind,
  Stars,
  PencilLine,
  BookOpen,
  UserCheck,
} from 'lucide-react';
import {
  DISCOVERY_CARD_POINTS,
  useMockStore,
} from '../../../shared/store/mockStore';
import { PointRewardPill } from '../../../shared/components/PointRewardPill';
import { EmotionalGauge } from './EmotionalGauge';

const HOBBY_PRESETS = [
  'Building Arduino sensor gadgets',
  'Sketching UI layouts & comic storyboards',
  'Long-distance trail running',
  'Playing narrative indie games',
  'Photography & video editing',
  '3D modeling / CAD',
  'Creative writing',
  'Volunteering or mentoring',
  'Music & audio mixing',
  'Robotics / Coding',
];

const SUBJECT_PRESETS = [
  'Life Sciences (Biology)',
  'Physical Sciences',
  'Mathematics',
  'Visual Arts & Design',
  'English Home Language',
  'Information Technology / Robotics',
  'Geography',
  'History',
  'Accounting & Business',
];

const COMMON_FEARS = [
  'Choosing the wrong degree',
  'Financial pressure',
  "Not knowing what I'm good at",
  'Closing off Grade 11 subject doors',
  'Disappointing family expectations',
  'Feeling behind classmates',
];

const MOOD_CARDS = [
  {
    id: 'Quietly Hopeful',
    title: 'Quietly Hopeful',
    subtitle: 'Still figuring things out, but excited to see options.',
    icon: Sun,
  },
  {
    id: 'Curious but Overwhelmed',
    title: 'Curious but Overwhelmed',
    subtitle: 'Interested in lots of things, unsure how to narrow down.',
    icon: Wind,
  },
  {
    id: 'Stressed by Comparison',
    title: 'Stressed by Comparison',
    subtitle: 'Everyone else seems decided and I feel pressure.',
    icon: CloudRain,
  },
  {
    id: 'Foggy & Uncertain',
    title: 'Foggy & Uncertain',
    subtitle: 'Not sure where my strengths fit yet—need a calm starting point.',
    icon: HelpCircle,
  },
  {
    id: 'Calm & Ready',
    title: 'Calm & Ready',
    subtitle: 'Feeling steady and open to testing possibilities.',
    icon: Stars,
  },
];

type WizardStep = 1 | 2 | 3;

export const LearnerFirstContactWizard: React.FC = () => {
  const {
    ecr,
    rewards,
    awardMomentumTask,
    saveDiscoveryFirstContact,
    setActiveSection,
  } = useMockStore();
  const { intake, emotionalMapping, firstContactCompleted } = ecr.discovery;
  const isCardAwarded = (taskId: string) => rewards.rewardedTaskIds.includes(taskId);

  const [step, setStep] = useState<WizardStep>(1);

  // Local draft state initialized from mockStore so learner can edit smoothly & commit on Step 3
  const [hobbies, setHobbies] = useState<string[]>(intake.hobbies);
  const [customHobby, setCustomHobby] = useState('');
  const [lovedSubjects, setLovedSubjects] = useState<string[]>(intake.favoriteSubjects);
  const [hatedSubjects, setHatedSubjects] = useState<string[]>(intake.challengingSubjects);
  const [customSubject, setCustomSubject] = useState('');
  const [farFetchedDreams, setFarFetchedDreams] = useState(intake.farFetchedDreams);
  const [preferredWorkStyle, setPreferredWorkStyle] = useState(intake.preferredWorkStyle);
  const [roleModels, setRoleModels] = useState(intake.roleModels);
  const [newRmName, setNewRmName] = useState('');
  const [newRmField, setNewRmField] = useState('');
  const [newRmWhy, setNewRmWhy] = useState('');

  // Step 2 Emotional Mapping draft state
  const [selectedMood, setSelectedMood] = useState(emotionalMapping.selectedMood);
  const [anxietyLevel, setAnxietyLevel] = useState(emotionalMapping.anxietyLevel);
  const [confidenceLevel, setConfidenceLevel] = useState(emotionalMapping.confidenceLevel);
  const [clarityLevel, setClarityLevel] = useState(emotionalMapping.clarityLevel);
  const [recordedFears, setRecordedFears] = useState<string[]>(
    emotionalMapping.recordedFears
  );
  const [customFear, setCustomFear] = useState('');
  const [recordedHopes, setRecordedHopes] = useState<string[]>(
    emotionalMapping.recordedHopes
  );
  const [customHope, setCustomHope] = useState('');
  const [quote, setQuote] = useState(emotionalMapping.learnerCheckinQuote);
  const [justSaved, setJustSaved] = useState(false);

  const toggleItem = (list: string[], setList: (v: string[]) => void, value: string) => {
    setList(list.includes(value) ? list.filter((i) => i !== value) : [...list, value]);
  };

  const toggleLovedSubject = (subj: string) => {
    if (lovedSubjects.includes(subj)) {
      setLovedSubjects(lovedSubjects.filter((s) => s !== subj));
    } else {
      setLovedSubjects([...lovedSubjects, subj]);
      setHatedSubjects(hatedSubjects.filter((s) => s !== subj));
    }
  };

  const toggleHatedSubject = (subj: string) => {
    if (hatedSubjects.includes(subj)) {
      setHatedSubjects(hatedSubjects.filter((s) => s !== subj));
    } else {
      setHatedSubjects([...hatedSubjects, subj]);
      setLovedSubjects(lovedSubjects.filter((s) => s !== subj));
    }
  };

  const handleAddCustomHobby = (e: React.FormEvent) => {
    e.preventDefault();
    const val = customHobby.trim();
    if (!val) return;
    if (!hobbies.includes(val)) setHobbies([...hobbies, val]);
    setCustomHobby('');
  };

  const handleAddCustomSubject = (target: 'loved' | 'hated') => {
    const val = customSubject.trim();
    if (!val) return;
    if (target === 'loved') {
      if (!lovedSubjects.includes(val)) setLovedSubjects([...lovedSubjects, val]);
      setHatedSubjects(hatedSubjects.filter((s) => s !== val));
    } else {
      if (!hatedSubjects.includes(val)) setHatedSubjects([...hatedSubjects, val]);
      setLovedSubjects(lovedSubjects.filter((s) => s !== val));
    }
    setCustomSubject('');
  };

  const handleAddRoleModel = () => {
    if (!newRmName.trim()) return;
    setRoleModels([
      ...roleModels,
      {
        name: newRmName.trim(),
        field: newRmField.trim() || 'Creative & Impact',
        whyAdmired:
          newRmWhy.trim() || 'Inspires me to combine curiosity with real-world impact.',
      },
    ]);
    setNewRmName('');
    setNewRmField('');
    setNewRmWhy('');
  };

  const handleAddCustomFear = (e: React.FormEvent) => {
    e.preventDefault();
    const val = customFear.trim();
    if (!val) return;
    if (!recordedFears.includes(val)) setRecordedFears([...recordedFears, val]);
    setCustomFear('');
  };

  const handleAddCustomHope = (e: React.FormEvent) => {
    e.preventDefault();
    const val = customHope.trim();
    if (!val) return;
    if (!recordedHopes.includes(val)) setRecordedHopes([...recordedHopes, val]);
    setCustomHope('');
  };

  const handleCompleteFirstContact = () => {
    saveDiscoveryFirstContact({
      intake: {
        hobbies,
        favoriteSubjects: lovedSubjects,
        challengingSubjects: hatedSubjects,
        farFetchedDreams,
        preferredWorkStyle,
        roleModels,
      },
      emotionalMapping: {
        selectedMood,
        anxietyLevel,
        confidenceLevel,
        clarityLevel,
        recordedFears,
        recordedHopes,
        learnerCheckinQuote: quote,
      },
    });
    setJustSaved(true);
    setStep(3);
    window.setTimeout(() => setJustSaved(false), 3000);
  };

  const allSubjectChoices = Array.from(
    new Set([...SUBJECT_PRESETS, ...lovedSubjects, ...hatedSubjects])
  );
  const allHobbyChoices = Array.from(new Set([...HOBBY_PRESETS, ...hobbies]));
  const allFearChoices = Array.from(new Set([...COMMON_FEARS, ...recordedFears]));

  const derivedArchetype =
    lovedSubjects.some((s) => s.toLowerCase().includes('science') || s.includes('Math')) &&
    (lovedSubjects.some((s) => s.toLowerCase().includes('art') || s.includes('Design')) ||
      hobbies.some((h) => h.toLowerCase().includes('sketch') || h.toLowerCase().includes('story')))
      ? 'Analytical-Creative Bridge'
      : 'Curious Systems Explorer';

  return (
    <div className="space-y-6">
      {/* Conversational Wizard Header */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
                <HeartPulse className="h-3.5 w-3.5" />
                Stage 1 · Discovery Consultation
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                &ldquo;First Contact&rdquo; Intake
              </span>
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold text-slate-900">
              First Contact: Let&apos;s Map Your Story &amp; Headspace
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-600">
              Not a test, and nothing here locks you in. Share what makes you curious—and how career decisions feel right now—so Dr. Sarah can tailor your possibilities calmly.
            </p>
          </div>

          {firstContactCompleted && step !== 3 && (
            <button
              type="button"
              onClick={() => setStep(3)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-800 transition hover:bg-teal-100"
            >
              <Sparkles className="h-3.5 w-3.5" />
              View Baseline Profile
            </button>
          )}
        </div>

        {/* 3-Step Interactive Progress Bar */}
        <div className="mt-5 grid gap-2.5 sm:grid-cols-3">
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
                onClick={() => setStep(item.num)}
                className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${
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
      </section>

      {/* STEP 1: INTERESTS & STORY */}
      {step === 1 && (
        <div className="space-y-5">
          {/* Dr. Sarah Conversational Prompt */}
          <div className="flex items-start gap-3 rounded-2xl border border-teal-200/80 bg-teal-50/60 p-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-700 font-display text-xs font-bold text-white">
              DS
            </div>
            <div className="text-sm text-teal-950">
              <p className="font-semibold">Dr. Sarah Chen says:</p>
              <p className="mt-0.5 text-xs leading-relaxed text-teal-900">
                &ldquo;Hey {ecr.learner.preferredName}! Before we look at university brochures or marks, tell me what you naturally gravitate toward on a free afternoon—and what subjects make time fly versus drag.&rdquo;
              </p>
            </div>
          </div>

          {/* Hobbies & Curiosity Tags */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  1. What hobbies or rabbit holes energize you?
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Tap everything that feels like &ldquo;you&rdquo;, or add your own below.
                </p>
              </div>
              <PointRewardPill
                points={DISCOVERY_CARD_POINTS.hobbies}
                earned={isCardAwarded('discovery:hobbies')}
              />
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {allHobbyChoices.map((hobby) => {
                const selected = hobbies.includes(hobby);
                return (
                  <button
                    key={hobby}
                    type="button"
                    onClick={() => {
                      const next = selected
                        ? hobbies.filter((i) => i !== hobby)
                        : [...hobbies, hobby];
                      setHobbies(next);
                      if (next.length > 0) {
                        awardMomentumTask(
                          'discovery:hobbies',
                          DISCOVERY_CARD_POINTS.hobbies,
                          'Hobbies & Curiosity Intake'
                        );
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                      selected
                        ? 'border-teal-600 bg-teal-700 text-white shadow-xs'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-300 hover:bg-white'
                    }`}
                  >
                    {selected && <Check className="h-3 w-3" />}
                    {hobby}
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={(e) => {
                handleAddCustomHobby(e);
                if (customHobby.trim()) {
                  awardMomentumTask(
                    'discovery:hobbies',
                    DISCOVERY_CARD_POINTS.hobbies,
                    'Hobbies & Curiosity Intake'
                  );
                }
              }}
              className="mt-4 flex max-w-md gap-2"
            >
              <input
                type="text"
                value={customHobby}
                onChange={(e) => setCustomHobby(e.target.value)}
                placeholder="Add another hobby (e.g., Skateboarding, Chess)..."
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 outline-none focus:border-teal-500 focus:bg-white"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl bg-teal-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-teal-800"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </form>
          </section>

          {/* Subjects Loved vs Subjects Hated/Draining */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  2. Subjects you love vs. subjects that drain you
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Be honest! Knowing what drains your battery is just as useful as knowing what you ace.
                </p>
              </div>
              <PointRewardPill
                points={DISCOVERY_CARD_POINTS.subjects}
                earned={isCardAwarded('discovery:subjects')}
              />
            </div>

            <div className="mt-4 grid gap-5 lg:grid-cols-2">
              <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">
                  Subjects I Love / Look Forward To
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {allSubjectChoices.map((subj) => {
                    const active = lovedSubjects.includes(subj);
                    return (
                      <button
                        key={`love-${subj}`}
                        type="button"
                        onClick={() => {
                          toggleLovedSubject(subj);
                          awardMomentumTask(
                            'discovery:subjects',
                            DISCOVERY_CARD_POINTS.subjects,
                            'Subject Affinities Intake'
                          );
                        }}
                        className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                          active
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300'
                        }`}
                      >
                        {subj}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-amber-200/80 bg-amber-50/40 p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-amber-900">
                  Subjects I Hate / Feel Drained By
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {allSubjectChoices.map((subj) => {
                    const active = hatedSubjects.includes(subj);
                    return (
                      <button
                        key={`hate-${subj}`}
                        type="button"
                        onClick={() => {
                          toggleHatedSubject(subj);
                          awardMomentumTask(
                            'discovery:subjects',
                            DISCOVERY_CARD_POINTS.subjects,
                            'Subject Affinities Intake'
                          );
                        }}
                        className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                          active
                            ? 'border-amber-600 bg-amber-600 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-amber-300'
                        }`}
                      >
                        {subj}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={customSubject}
                onChange={(e) => setCustomSubject(e.target.value)}
                placeholder="Add a specific subject or topic..."
                className="w-full max-w-xs rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 outline-none focus:border-teal-500 focus:bg-white"
              />
              <button
                type="button"
                onClick={() => {
                  if (customSubject.trim()) {
                    awardMomentumTask(
                      'discovery:subjects',
                      DISCOVERY_CARD_POINTS.subjects,
                      'Subject Affinities Intake'
                    );
                  }
                  handleAddCustomSubject('loved');
                }}
                className="rounded-xl bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                + Add to Loved
              </button>
              <button
                type="button"
                onClick={() => {
                  if (customSubject.trim()) {
                    awardMomentumTask(
                      'discovery:subjects',
                      DISCOVERY_CARD_POINTS.subjects,
                      'Subject Affinities Intake'
                    );
                  }
                  handleAddCustomSubject('hated');
                }}
                className="rounded-xl bg-amber-700 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-800"
              >
                + Add to Draining
              </button>
            </div>
          </section>

          {/* Far-Fetched Dreams & Role Models */}
          <section className="grid gap-5 lg:grid-cols-2">
            <div className="min-w-0 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Stars className="h-4 w-4 text-indigo-700" />
                  <h2 className="font-display text-base font-bold text-slate-900">
                    3. &ldquo;Far-Fetched Dreams&rdquo; Prompt
                  </h2>
                </div>
                <PointRewardPill
                  points={DISCOVERY_CARD_POINTS.dreams}
                  earned={isCardAwarded('discovery:dreams')}
                />
              </div>
              <p className="mt-1 text-xs text-slate-500">
                If money, marks, or realistic expectations weren&apos;t in the room—what wild future sounds secretly amazing?
              </p>
              <textarea
                rows={4}
                value={farFetchedDreams}
                onChange={(e) => setFarFetchedDreams(e.target.value)}
                onBlur={() => {
                  if (farFetchedDreams.trim()) {
                    awardMomentumTask(
                      'discovery:dreams',
                      DISCOVERY_CARD_POINTS.dreams,
                      'Far-Fetched Dreams Prompt'
                    );
                  }
                }}
                placeholder="Write anything without filtering yourself..."
                className="mt-3 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-800 outline-none focus:border-teal-500 focus:bg-white"
              />

              <label className="mt-4 block text-xs font-bold text-slate-800">
                How do you prefer to work day-to-day?
              </label>
              <textarea
                rows={2}
                value={preferredWorkStyle}
                onChange={(e) => setPreferredWorkStyle(e.target.value)}
                className="mt-1.5 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-800 outline-none focus:border-teal-500 focus:bg-white"
              />
            </div>

            {/* Role Models */}
            <div className="min-w-0 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    4. People or Creators You Admire
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Scientists, designers, athletes, YouTubers, or fictional builders.
                  </p>
                </div>
                <PointRewardPill
                  points={DISCOVERY_CARD_POINTS.roleModels}
                  earned={isCardAwarded('discovery:role-models')}
                />
              </div>

              <div className="mt-3 space-y-2.5">
                {roleModels.map((rm, idx) => (
                  <div
                    key={`${rm.name}-${idx}`}
                    className="flex min-w-0 items-start justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900">
                        {rm.name}{' '}
                        <span className="font-medium text-indigo-700">· {rm.field}</span>
                      </p>
                      <p className="mt-0.5 text-slate-600">{rm.whyAdmired}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setRoleModels(roleModels.filter((_, i) => i !== idx))
                      }
                      aria-label={`Remove ${rm.name}`}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="mt-3 grid gap-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    value={newRmName}
                    onChange={(e) => setNewRmName(e.target.value)}
                    placeholder="Name (e.g., Marques Brownlee)"
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-teal-500"
                  />
                  <input
                    type="text"
                    value={newRmField}
                    onChange={(e) => setNewRmField(e.target.value)}
                    placeholder="Field (e.g., Tech Storytelling)"
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-teal-500"
                  />
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newRmWhy}
                    onChange={(e) => setNewRmWhy(e.target.value)}
                    placeholder="Why do they inspire you?"
                    className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-teal-500"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (newRmName.trim()) {
                        awardMomentumTask(
                          'discovery:role-models',
                          DISCOVERY_CARD_POINTS.roleModels,
                          'Role Models Intake'
                        );
                      }
                      handleAddRoleModel();
                    }}
                    className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-teal-800"
                  >
                    + Add
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Footer Navigation */}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                if (hobbies.length > 0) {
                  awardMomentumTask(
                    'discovery:hobbies',
                    DISCOVERY_CARD_POINTS.hobbies,
                    'Hobbies & Curiosity Intake'
                  );
                }
                if (lovedSubjects.length > 0 || hatedSubjects.length > 0) {
                  awardMomentumTask(
                    'discovery:subjects',
                    DISCOVERY_CARD_POINTS.subjects,
                    'Subject Affinities Intake'
                  );
                }
                if (farFetchedDreams.trim()) {
                  awardMomentumTask(
                    'discovery:dreams',
                    DISCOVERY_CARD_POINTS.dreams,
                    'Far-Fetched Dreams Prompt'
                  );
                }
                if (roleModels.length > 0) {
                  awardMomentumTask(
                    'discovery:role-models',
                    DISCOVERY_CARD_POINTS.roleModels,
                    'Role Models Intake'
                  );
                }
                setStep(2);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800"
            >
              <span>Continue to Emotional Mapping</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: EMOTIONAL MAPPING */}
      {step === 2 && (
        <div className="space-y-5">
          {/* Conversational Prompt */}
          <div className="flex items-start gap-3 rounded-2xl border border-indigo-200/80 bg-indigo-50/60 p-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-700 font-display text-xs font-bold text-white">
              DS
            </div>
            <div className="text-sm text-indigo-950">
              <p className="font-semibold">Dr. Sarah Chen says:</p>
              <p className="mt-0.5 text-xs leading-relaxed text-indigo-900">
                &ldquo;Choosing subjects in Grade 10 can stir up real anxiety. Mapping how anxious, confident, and clear you feel helps us pace your next steps gently.&rdquo;
              </p>
            </div>
          </div>

          {/* Mood Cards */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h2 className="font-display text-base font-bold text-slate-900">
                1. Which mood card matches how you feel about your future today?
              </h2>
              <PointRewardPill
                points={DISCOVERY_CARD_POINTS.mood}
                earned={isCardAwarded('discovery:mood')}
              />
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {MOOD_CARDS.map((mood) => {
                const Icon = mood.icon;
                const active = selectedMood === mood.id;
                return (
                  <button
                    key={mood.id}
                    type="button"
                    onClick={() => {
                      setSelectedMood(mood.id);
                      awardMomentumTask(
                        'discovery:mood',
                        DISCOVERY_CARD_POINTS.mood,
                        'Mood Card Check-In'
                      );
                    }}
                    className={`flex flex-col items-start rounded-2xl border p-3.5 text-left transition ${
                      active
                        ? 'border-teal-600 bg-teal-50 ring-2 ring-teal-500/20'
                        : 'border-slate-200 bg-slate-50/70 hover:border-teal-300 hover:bg-white'
                    }`}
                  >
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                        active
                          ? 'bg-teal-700 text-white'
                          : 'bg-white text-slate-600 ring-1 ring-slate-200'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <p className="mt-2.5 font-display text-xs font-bold text-slate-900">
                      {mood.title}
                    </p>
                    <p className="mt-1 text-[11px] leading-snug text-slate-500">
                      {mood.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Emotional Sliders */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h2 className="font-display text-base font-bold text-slate-900">
                2. Check-In Gauges (1–10)
              </h2>
              <PointRewardPill
                points={DISCOVERY_CARD_POINTS.gauges}
                earned={isCardAwarded('discovery:gauges')}
              />
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {/* Anxiety */}
              <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4">
                <div className="flex items-center justify-between">
                  <label htmlFor="wizard-anxiety" className="text-xs font-bold text-slate-800">
                    Career Anxiety
                  </label>
                  <span className="rounded-lg bg-amber-100 px-2.5 py-0.5 font-display text-sm font-bold text-amber-900">
                    {anxietyLevel}/10
                  </span>
                </div>
                <input
                  id="wizard-anxiety"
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
                  <span>1 · Very Calm</span>
                  <span>10 · Very Anxious</span>
                </div>
              </div>

              {/* Confidence */}
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
                <div className="flex items-center justify-between">
                  <label htmlFor="wizard-confidence" className="text-xs font-bold text-slate-800">
                    Self-Confidence
                  </label>
                  <span className="rounded-lg bg-emerald-100 px-2.5 py-0.5 font-display text-sm font-bold text-emerald-900">
                    {confidenceLevel}/10
                  </span>
                </div>
                <input
                  id="wizard-confidence"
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
                  <span>1 · Unsure</span>
                  <span>10 · Grounded</span>
                </div>
              </div>

              {/* Clarity */}
              <div className="rounded-2xl border border-teal-200 bg-teal-50/40 p-4">
                <div className="flex items-center justify-between">
                  <label htmlFor="wizard-clarity" className="text-xs font-bold text-slate-800">
                    Direction Clarity
                  </label>
                  <span className="rounded-lg bg-teal-100 px-2.5 py-0.5 font-display text-sm font-bold text-teal-900">
                    {clarityLevel}/10
                  </span>
                </div>
                <input
                  id="wizard-clarity"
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
          </section>

          {/* Common Fears & Hopes */}
          <section className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    3. Common Fears on Your Mind
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Select any worries you relate to—naming them makes them easier to plan around.
                  </p>
                </div>
                <PointRewardPill
                  points={DISCOVERY_CARD_POINTS.fears}
                  earned={isCardAwarded('discovery:fears')}
                />
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {allFearChoices.map((fear) => {
                  const selected = recordedFears.includes(fear);
                  return (
                    <button
                      key={fear}
                      type="button"
                      onClick={() => {
                        toggleItem(recordedFears, setRecordedFears, fear);
                        awardMomentumTask(
                          'discovery:fears',
                          DISCOVERY_CARD_POINTS.fears,
                          'Naming Career Fears'
                        );
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                        selected
                          ? 'border-amber-500 bg-amber-100 text-amber-950'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
                      }`}
                    >
                      {selected && <Check className="h-3 w-3" />}
                      {fear}
                    </button>
                  );
                })}
              </div>

              <form
                onSubmit={(e) => {
                  handleAddCustomFear(e);
                  if (customFear.trim()) {
                    awardMomentumTask(
                      'discovery:fears',
                      DISCOVERY_CARD_POINTS.fears,
                      'Naming Career Fears'
                    );
                  }
                }}
                className="mt-4 flex gap-2"
              >
                <input
                  type="text"
                  value={customFear}
                  onChange={(e) => setCustomFear(e.target.value)}
                  placeholder="Add another worry..."
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-teal-500 focus:bg-white"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-slate-800 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-900"
                >
                  + Add
                </button>
              </form>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h2 className="font-display text-base font-bold text-slate-900">
                  4. Hopes &amp; Personal Note to Future You
                </h2>
                <PointRewardPill
                  points={DISCOVERY_CARD_POINTS.hopes}
                  earned={isCardAwarded('discovery:hopes')}
                />
              </div>
              <div className="mt-3 space-y-2">
                {recordedHopes.map((hope, idx) => (
                  <div
                    key={`${hope}-${idx}`}
                    className="flex items-start justify-between gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/40 px-3 py-2 text-xs text-slate-700"
                  >
                    <span>{hope}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setRecordedHopes(recordedHopes.filter((_, i) => i !== idx))
                      }
                      aria-label="Remove hope"
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  handleAddCustomHope(e);
                  if (customHope.trim()) {
                    awardMomentumTask(
                      'discovery:hopes',
                      DISCOVERY_CARD_POINTS.hopes,
                      'Hopes & Aspirations'
                    );
                  }
                }}
                className="mt-3 flex gap-2"
              >
                <input
                  type="text"
                  value={customHope}
                  onChange={(e) => setCustomHope(e.target.value)}
                  placeholder="Add a hope for this year..."
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-teal-500 focus:bg-white"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-teal-700 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  + Add
                </button>
              </form>

              <label className="mt-4 block text-xs font-bold text-slate-800">
                One sentence about how this feels right now:
              </label>
              <input
                type="text"
                value={quote}
                onChange={(e) => setQuote(e.target.value)}
                onBlur={() => {
                  if (quote.trim()) {
                    awardMomentumTask(
                      'discovery:hopes',
                      DISCOVERY_CARD_POINTS.hopes,
                      'Hopes & Aspirations'
                    );
                  }
                }}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 outline-none focus:border-teal-500 focus:bg-white"
              />
            </div>
          </section>

          {/* Footer Navigation */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Interests &amp; Story</span>
            </button>

            <button
              type="button"
              onClick={() => {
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
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800"
            >
              <Sparkles className="h-4 w-4" />
              <span>Save &amp; Generate Baseline Profile</span>
              <span className="rounded-full bg-white/20 px-2 py-0.5 text-[11px]">
                +{DISCOVERY_CARD_POINTS.completeFirstContact} pts
              </span>
            </button>
          </div>
        </div>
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

          <section className="overflow-hidden rounded-2xl border border-teal-200 bg-white shadow-xs">
            {/* Profile Banner */}
            <div className="border-b border-teal-100 bg-gradient-to-r from-teal-700 to-indigo-800 p-6 text-white">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 font-display text-lg font-bold backdrop-blur-xs">
                    {ecr.learner.avatarInitials}
                  </div>
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold">
                      <Sparkles className="h-3 w-3" /> Baseline Learner Profile
                    </span>
                    <h2 className="mt-1 font-display text-xl font-bold sm:text-2xl">
                      {ecr.learner.name} · {derivedArchetype}
                    </h2>
                    <p className="text-xs text-teal-100">
                      {ecr.learner.grade} · {ecr.learner.school} · Mood: {emotionalMapping.selectedMood}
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
                    caption={`Mood: ${emotionalMapping.selectedMood}`}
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
                    {intake.hobbies.map((h) => (
                      <span
                        key={h}
                        className="rounded-full border border-teal-200 bg-white px-2.5 py-1 text-xs font-medium text-teal-900"
                      >
                        {h}
                      </span>
                    ))}
                  </div>
                  <p className="mt-3 text-xs text-slate-600">
                    <strong className="text-slate-800">Work Style:</strong>{' '}
                    {intake.preferredWorkStyle}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                  <p className="flex items-center gap-1.5 font-display text-sm font-bold text-slate-900">
                    <BookOpen className="h-4 w-4 text-indigo-700" />
                    Subject Affinities
                  </p>
                  <div className="mt-3 space-y-2.5 text-xs">
                    <div>
                      <span className="font-semibold text-emerald-800">Energizing / Loved:</span>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {intake.favoriteSubjects.map((s) => (
                          <span
                            key={s}
                            className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-medium text-emerald-900"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <span className="font-semibold text-amber-800">Draining / Challenging:</span>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {intake.challengingSubjects.map((s) => (
                          <span
                            key={s}
                            className="rounded-full bg-amber-100 px-2.5 py-0.5 font-medium text-amber-900"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Far-Fetched Dream Spotlight & Fears/Hopes */}
              <div className="grid gap-5 lg:grid-cols-2">
                <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/50 p-4">
                  <p className="flex items-center gap-1.5 font-display text-sm font-bold text-indigo-950">
                    <Stars className="h-4 w-4 text-indigo-700" />
                    Far-Fetched Dream North Star
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-indigo-900">
                    &ldquo;{intake.farFetchedDreams}&rdquo;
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
                  &ldquo;{emotionalMapping.learnerCheckinQuote}&rdquo;
                </p>
                <button
                  type="button"
                  onClick={() => setActiveSection('diagnosis')}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-800"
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
