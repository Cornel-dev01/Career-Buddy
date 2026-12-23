import React, { Suspense, useCallback, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Camera,
  Check,
  CheckCircle2,
  Gamepad2,
  GraduationCap,
  HeartPulse,
  LockKeyhole,
  Palette,
  Play,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import OrbitalCards from '../../../shared/components/OrbitalCards/OrbitalCards';
import { useMockStore } from '../../../shared/store/mockStore';
import { UserRole } from '../../../shared/types/ecr';
import { COLOR_THEMES } from '../../../shared/theme/themes';
import { RegistrationLoader } from '../../../shared/components/RegistrationLoader/RegistrationLoader';

const OwlEvolution3D = React.lazy(() =>
  import('../../../shared/components/three/OwlEvolution3D').then((m) => ({
    default: m.OwlEvolution3D,
  }))
);

const GRADE_OPTIONS = [
  'Grade 4',
  'Grade 5',
  'Grade 6',
  'Grade 7',
  'Grade 8',
  'Grade 9',
  'Grade 10',
  'Grade 11',
  'Grade 12',
];

const RPG_LAUNCH_STEPS = [
  'Forging your Level 1 Hero Card...',
  'Waking up Dr. Hoot · AI Career Doctor...',
  'Unlocking Zone 1: Origin Camp!',
] as const;

export const HomePage: React.FC = () => {
  const {
    loginAccount,
    loadDemoHeroAccount,
    registerAccount,
    startOwlIntro,
    rewards,
    appearance,
    setColorTheme,
  } = useMockStore();
  const reducedMotion3D = rewards?.reducedMotion3D ?? false;
  const primaryButtonColor = 'bg-teal-600 hover:bg-teal-700';

  const [authTab, setAuthTab] = useState<'register' | 'login'>('register');
  const [authRole, setAuthRole] = useState<UserRole>('learner');
  const [createStep, setCreateStep] = useState<1 | 2 | 3>(1);

  // Clean independent Character Creation state (zero pre-filled student defaults)
  const [regName, setRegName] = useState('');
  const [regCallsign, setRegCallsign] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regGradeOrCred, setRegGradeOrCred] = useState('');
  const [regSchool, setRegSchool] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regCompanionName, setRegCompanionName] = useState('');
  const [regHeroMotto, setRegHeroMotto] = useState('');
  const [regAvatarDataUrl, setRegAvatarDataUrl] = useState<string | undefined>(
    undefined
  );

  // Sign In state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [registrationInProgress, setRegistrationInProgress] = useState(false);

  const handleRoleSelection = (selectedRole: UserRole) => {
    if (selectedRole === authRole) return;
    setAuthRole(selectedRole);
    setCreateStep(1);
    setRegGradeOrCred(
      selectedRole === 'learner' ? '' : 'Clinical Career Mentor, Ed.D.'
    );
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRegAvatarDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const canAdvanceStep1 =
    regName.trim().length > 0 &&
    regEmail.trim().length > 0 &&
    regPassword.length >= 6;

  const handleAuthSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (authTab === 'register') {
      if (authRole === 'learner' && createStep < 3) {
        if (createStep === 1 && !canAdvanceStep1) return;
        setCreateStep((prev) => (prev === 1 ? 2 : 3));
        return;
      }
      if (!regName.trim() || !regEmail.trim()) return;
      if (authRole === 'learner') {
        startOwlIntro({
          fullName: regName,
          email: regEmail,
          role: 'learner',
          gradeOrCredential: regGradeOrCred,
          school: regSchool,
          callsign: regCallsign,
          companionName: regCompanionName,
          heroMotto: regHeroMotto,
          avatarDataUrl: regAvatarDataUrl,
        });
        return;
      }
      setRegistrationInProgress(true);
      return;
    }

    loginAccount({
      email: loginEmail.trim() || 'explorer@careerbuddy.edu',
      role: authRole,
    });
  };

  const completeRegistration = useCallback(() => {
    registerAccount({
      fullName: regName,
      email: regEmail,
      role: authRole,
      gradeOrCredential: regGradeOrCred,
      school: authRole === 'learner' ? regSchool : undefined,
      callsign: authRole === 'learner' ? regCallsign : undefined,
      companionName: authRole === 'learner' ? regCompanionName : undefined,
      heroMotto: authRole === 'learner' ? regHeroMotto : undefined,
      avatarDataUrl: authRole === 'learner' ? regAvatarDataUrl : undefined,
    });
  }, [
    authRole,
    regAvatarDataUrl,
    regCallsign,
    regCompanionName,
    regEmail,
    regGradeOrCred,
    regHeroMotto,
    regName,
    regSchool,
    registerAccount,
  ]);

  const previewInitials =
    regName
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('') || 'CB';

  return (
    <div className="min-h-screen bg-[var(--cb-bg)] text-[var(--cb-text)]">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-700/80 dark:bg-slate-900/90">
        <div className="flex w-full items-center justify-between gap-2.5 px-4 py-3 sm:gap-4 sm:px-6 sm:py-3.5 lg:px-10 xl:px-14">
          <a href="/" className="flex min-w-0 items-center gap-2.5 sm:gap-3" aria-label="Career Buddy home">
            <span className="h-9 w-9 shrink-0 overflow-hidden rounded-xl border border-teal-200 bg-white shadow-xs sm:h-10 sm:w-10 dark:border-teal-500/40 dark:bg-slate-800">
              <img
                src="/logo/owl-doctor.svg"
                alt=""
                className="h-full w-full object-contain"
              />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-display text-base font-bold tracking-tight text-slate-900 sm:text-lg dark:text-white">
                Career Buddy
              </span>
              <span className="block truncate font-game text-[10px] uppercase tracking-wider text-teal-700 sm:text-[11px] dark:text-teal-300">
                Career Quest · Mentorship RPG
              </span>
            </span>
          </a>
          <nav className="hidden items-center gap-6 text-xs font-semibold text-slate-600 sm:flex dark:text-slate-300">
            <a href="#method" className="transition hover:text-teal-700 dark:hover:text-teal-300">
              The Method
            </a>
            <a href="#journey" className="transition hover:text-teal-700 dark:hover:text-teal-300">
              Quest Map
            </a>
            <a href="#auth" className="transition hover:text-teal-700 dark:hover:text-teal-300">
              Press Start
            </a>
          </nav>
          <a
            href="#auth"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-teal-700 px-3 py-2 font-game text-[11px] font-bold uppercase tracking-wider text-white shadow-xs transition hover:bg-teal-800 sm:px-4 sm:text-xs"
          >
            Press Start
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </header>

      <main>
        <section className="mx-auto w-full max-w-[1760px] px-4 py-8 sm:px-6 sm:py-12 lg:px-10 lg:py-16 xl:px-14">
          <div className="grid items-center gap-7 sm:gap-10 lg:grid-cols-12">
            <div className="space-y-5 sm:space-y-6 lg:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 font-game text-[11px] font-bold uppercase tracking-wider text-teal-800 sm:px-3.5 sm:text-xs dark:border-teal-500/35 dark:bg-teal-500/15 dark:text-teal-200">
                <Gamepad2 className="h-3.5 w-3.5 shrink-0" />
                Level Up Your Future · Career Quest LMS
              </span>
              <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl lg:leading-[1.1] dark:text-white">
                Build a career you{' '}
                <span className="bg-gradient-to-r from-teal-500 via-cyan-500 to-amber-500 bg-clip-text text-transparent">
                  explore, master, and level up
                </span>{' '}
                into.
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
                Explore interactive 3D worlds, earn XP and Career Coins,
                complete daily quests, and follow a living learning roadmap with
                your companion Dr. Hoot.
              </p>
              <a
                href="#auth"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 font-game text-sm font-bold uppercase tracking-wider text-white shadow-sm transition hover:bg-teal-800 sm:w-auto"
              >
                <GraduationCap className="h-4 w-4" />
                Create Player or Sign In
                <ArrowRight className="h-4 w-4" />
              </a>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 pt-1 text-xs font-medium text-slate-600 sm:gap-x-6 sm:gap-y-3 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <HeartPulse className="h-4 w-4 text-teal-500" />
                  RPG Emotional Stats
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-cyan-500" />
                  Interactive 3D &amp; 2D Worlds
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Award className="h-4 w-4 text-amber-500" />
                  Trophy Vault &amp; Quests
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div
                id="journey"
                className="hud-panel rounded-2xl p-4 shadow-sm sm:rounded-3xl sm:p-6"
              >
                <div
                  className={
                    reducedMotion3D
                      ? 'overflow-hidden rounded-xl'
                      : 'overflow-hidden rounded-2xl border border-[var(--cb-border)]'
                  }
                >
                  <Suspense
                    fallback={
                      <div className="flex h-56 items-center justify-center bg-[var(--cb-surface-alt)] font-game text-xs text-teal-500 sm:h-64">
                        Summoning Dr. Hoot...
                      </div>
                    }
                  >
                    <OwlEvolution3D
                      level={20}
                      mode="card"
                      showBadge={false}
                      followCursor
                      isolateCurrentStage
                      zoomFactor={0.66}
                      reducedMotion={reducedMotion3D}
                      className={reducedMotion3D ? 'w-full' : 'h-56 w-full sm:h-64'}
                    />
                  </Suspense>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-game text-xs font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                      Meet Dr. Hoot
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                      {reducedMotion3D ? 'Your Career Quest Buddy' : 'Your 3D Career Quest Buddy'}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full border border-teal-300/60 bg-teal-50 px-3 py-1 font-game text-xs font-bold text-teal-700 dark:border-teal-500/40 dark:bg-teal-500/15 dark:text-teal-300">
                    Grades 4–12
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-2 sm:p-2.5">
                    <p className="font-game font-bold text-teal-600 dark:text-teal-400">01. Map</p>
                    <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">Know yourself</p>
                  </div>
                  <div className="rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-2 sm:p-2.5">
                    <p className="font-game font-bold text-cyan-600 dark:text-cyan-400">02. Explore</p>
                    <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                      {reducedMotion3D ? 'Try fun paths' : 'Try 3D paths'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-2 sm:p-2.5">
                    <p className="font-game font-bold text-amber-600 dark:text-amber-400">03. Grow</p>
                    <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">Earn trophies</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="method" aria-label="The Career Buddy Method">
          <OrbitalCards
            eyebrow="The Career Buddy Method"
            headline="Turning career uncertainty into a clear, living learning quest."
            cardCount={6}
          />
        </section>

        <section
          id="auth"
          className="mx-auto flex w-full max-w-[1760px] items-center px-4 py-10 sm:px-6 sm:py-12 lg:min-h-[calc(100vh-140px)] lg:px-10 lg:py-16 xl:px-14"
        >
          <div className="grid w-full items-center gap-8 sm:gap-10 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 font-game text-xs font-bold uppercase tracking-wider text-teal-800 dark:border dark:border-teal-500/35 dark:bg-teal-500/15 dark:text-teal-200">
                <Gamepad2 className="h-3.5 w-3.5" />
                {authTab === 'register' && authRole === 'learner'
                  ? 'Character Creation Mode'
                  : 'Enter Career Buddy'}
              </span>
              <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                {authRole === 'doctor'
                  ? 'Career Doctor Clinical & A2A Oversight'
                  : authTab === 'register'
                  ? 'Create Your Level 1 Hero & Begin Your Quest'
                  : 'Welcome Back, Explorer'}
              </h2>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {authRole === 'doctor'
                  ? 'Review learner Electronic Career Records, inspect AI Career Doctor A2A handoffs, and keep private clinical notes strictly isolated.'
                  : 'Every answer you share in Career Buddy is 100% yours. Start at Level 1 with your Owl Egg and let Dr. Hoot · AI Career Doctor guide you as you unlock all 5 world zones.'}
              </p>
              <div className="space-y-3 pt-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-700/80 dark:bg-slate-800/70">
                  <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    Unlock 5 Progressive RPG Zones
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-300">
                    Origin Camp → Career Village → Skill Academy → Mentor Tower → Hall of Vanguards. Level up naturally with zero stress or timers.
                  </p>
                </div>
                <div className="rounded-2xl border border-teal-200 bg-teal-50/50 p-4 dark:border-teal-500/35 dark:bg-teal-500/10">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-teal-950 dark:text-teal-100">
                    <ShieldCheck className="h-4 w-4 text-teal-700 dark:text-teal-300" />
                    {authRole === 'doctor'
                      ? 'Unrestricted Career Doctor Mode'
                      : 'Independent Voice · AI Career Doctor Guided'}
                  </p>
                  <p className="mt-1 text-xs text-teal-900 dark:text-teal-200">
                    {authRole === 'doctor'
                      ? 'All 5 ECR stages and private clinical notes stay immediately accessible.'
                      : 'No preset stereotypes or forced answers — Dr. Hoot listens to your own words to unlock tailored careers.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:rounded-3xl sm:p-8 lg:col-span-7 dark:border-slate-700/80 dark:bg-slate-900/90">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-700/70">
                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1 dark:border-slate-700 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('register');
                      setCreateStep(1);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                      authTab === 'register'
                        ? `${primaryButtonColor} text-white shadow-xs`
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    {authRole === 'learner' ? 'Create Hero' : 'Register'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthTab('login')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                      authTab === 'login'
                        ? `${primaryButtonColor} text-white shadow-xs`
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    <LockKeyhole className="h-3.5 w-3.5" />
                    Sign In
                  </button>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs">
                  <span className="font-medium text-slate-500 dark:text-slate-400">Mode:</span>
                  <button
                    type="button"
                    onClick={() => handleRoleSelection('learner')}
                    className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                      authRole === 'learner'
                        ? 'bg-teal-700 text-white shadow-xs'
                        : 'text-slate-500 hover:bg-teal-50 hover:text-teal-800 dark:text-slate-300 dark:hover:bg-teal-500/20 dark:hover:text-teal-200'
                    }`}
                  >
                    Student Hero
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRoleSelection('doctor')}
                    className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                      authRole === 'doctor'
                        ? 'bg-teal-700 text-white shadow-xs'
                        : 'text-slate-500 hover:bg-teal-50 hover:text-teal-800 dark:text-slate-300 dark:hover:bg-teal-500/20 dark:hover:text-teal-200'
                    }`}
                  >
                    Career Doctor
                  </button>
                </span>
              </div>

              {authTab === 'register' && authRole === 'learner' ? (
                <form onSubmit={handleAuthSubmit} className="mt-5 space-y-5">
                  {/* 3-Step Character Creation Progress */}
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { num: 1 as const, label: '1. Hero Info' },
                      { num: 2 as const, label: '2. World & Look' },
                      { num: 3 as const, label: '3. Launch!' },
                    ].map((s) => {
                      const active = createStep === s.num;
                      const done = createStep > s.num;
                      return (
                        <button
                          key={s.num}
                          type="button"
                          onClick={() => {
                            if (s.num === 1 || canAdvanceStep1) {
                              setCreateStep(s.num);
                            }
                          }}
                          className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 font-game text-[11px] font-bold uppercase tracking-wider transition ${
                            active
                              ? 'border-teal-600 bg-teal-50 text-teal-900 ring-2 ring-teal-500/20 dark:border-teal-400 dark:bg-teal-500/20 dark:text-teal-100'
                              : done
                              ? 'border-emerald-300 bg-emerald-50/70 text-emerald-800 dark:border-emerald-500/45 dark:bg-emerald-500/20 dark:text-emerald-200'
                              : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-400'
                          }`}
                        >
                          {done ? <Check className="h-3.5 w-3.5" /> : null}
                          <span>{s.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* STEP 1: HERO IDENTITY */}
                  {createStep === 1 && (
                    <div className="space-y-4">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="block">
                          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                            Full Name *
                          </span>
                          <input
                            type="text"
                            required
                            value={regName}
                            onChange={(e) => setRegName(e.target.value)}
                            placeholder="Your full name"
                            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-teal-400 dark:focus:bg-slate-800"
                          />
                        </label>
                        <label className="block">
                          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                            Hero Callsign / Nickname{' '}
                            <span className="font-normal text-slate-400">(optional)</span>
                          </span>
                          <input
                            type="text"
                            value={regCallsign}
                            onChange={(e) => setRegCallsign(e.target.value)}
                            placeholder="What should Dr. Hoot call you?"
                            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-teal-400 dark:focus:bg-slate-800"
                          />
                        </label>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="block">
                          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                            Current Grade
                          </span>
                          <select
                            value={regGradeOrCred}
                            onChange={(e) => setRegGradeOrCred(e.target.value)}
                            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:focus:border-teal-400 dark:focus:bg-slate-800"
                          >
                            <option value="">Choose your grade...</option>
                            {GRADE_OPTIONS.map((g) => (
                              <option key={g} value={g}>
                                {g}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="block">
                          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                            School Name{' '}
                            <span className="font-normal text-slate-400">(optional)</span>
                          </span>
                          <input
                            type="text"
                            value={regSchool}
                            onChange={(e) => setRegSchool(e.target.value)}
                            placeholder="Type your school name"
                            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-teal-400 dark:focus:bg-slate-800"
                          />
                        </label>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="block">
                          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                            Email Address *
                          </span>
                          <input
                            type="email"
                            required
                            value={regEmail}
                            onChange={(e) => setRegEmail(e.target.value)}
                            placeholder="you@school.edu"
                            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-teal-400 dark:focus:bg-slate-800"
                          />
                        </label>
                        <label className="block">
                          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                            Password * (min 6 chars)
                          </span>
                          <input
                            type="password"
                            required
                            minLength={6}
                            value={regPassword}
                            onChange={(e) => setRegPassword(e.target.value)}
                            placeholder="Create a secure password"
                            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-teal-400 dark:focus:bg-slate-800"
                          />
                        </label>
                      </div>

                      <button
                        type="submit"
                        disabled={!canAdvanceStep1}
                        className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 font-game text-xs font-bold uppercase tracking-wider text-white shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50 ${primaryButtonColor}`}
                      >
                        <span>Next: Style Your World &amp; Companion</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  )}

                  {/* STEP 2: WORLD THEME, PHOTO & COMPANION (ZERO FORCED TRAITS) */}
                  {createStep === 2 && (
                    <div className="space-y-4">
                      <div>
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                          <Palette className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                          Pick Your World Theme (Live Preview!)
                        </span>
                        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                          {COLOR_THEMES.map((theme) => {
                            const active = appearance.colorTheme === theme.id;
                            return (
                              <button
                                key={theme.id}
                                type="button"
                                onClick={() => setColorTheme(theme.id)}
                                className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-semibold transition ${
                                  active
                                    ? 'border-teal-600 bg-teal-50 text-teal-900 ring-2 ring-teal-500/20 dark:border-teal-400 dark:bg-teal-500/20 dark:text-teal-100'
                                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800'
                                }`}
                              >
                                <span
                                  className="h-4 w-4 shrink-0 rounded-full border border-black/15"
                                  style={{
                                    background: `linear-gradient(135deg, ${theme.swatches[0]} 50%, ${theme.swatches[1]} 50%)`,
                                  }}
                                />
                                <span className="truncate">{theme.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="block">
                          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                            Name Your Owl Companion{' '}
                            <span className="font-normal text-slate-400">(optional)</span>
                          </span>
                          <input
                            type="text"
                            value={regCompanionName}
                            onChange={(e) => setRegCompanionName(e.target.value)}
                            placeholder="Dr. Hoot"
                            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-teal-400 dark:focus:bg-slate-800"
                          />
                        </label>
                        <div className="block">
                          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                            Hero Avatar Photo{' '}
                            <span className="font-normal text-slate-400">(optional)</span>
                          </span>
                          <div className="mt-1 flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-teal-600 font-display text-xs font-bold text-white">
                              {regAvatarDataUrl ? (
                                <img
                                  src={regAvatarDataUrl}
                                  alt="Hero avatar preview"
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                previewInitials
                              )}
                            </div>
                            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800">
                              <Camera className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                              <span>{regAvatarDataUrl ? 'Change Photo' : 'Upload Photo'}</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handleAvatarUpload}
                                className="hidden"
                              />
                            </label>
                          </div>
                        </div>
                      </div>

                      <label className="block">
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                          Your Own Hero Motto{' '}
                          <span className="font-normal text-slate-400">(optional, completely in your own words)</span>
                        </span>
                        <input
                          type="text"
                          value={regHeroMotto}
                          onChange={(e) => setRegHeroMotto(e.target.value)}
                          placeholder="Write anything that inspires you—or leave blank!"
                          className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-teal-400 dark:focus:bg-slate-800"
                        />
                      </label>

                      <div className="flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => setCreateStep(1)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" />
                          Back
                        </button>
                        <button
                          type="submit"
                          className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3 font-game text-xs font-bold uppercase tracking-wider text-white shadow-sm transition ${primaryButtonColor}`}
                        >
                          <span>Preview My Hero Card</span>
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* STEP 3: LEVEL 1 HERO CARD PREVIEW & LAUNCH */}
                  {createStep === 3 && (
                    <div className="space-y-4">
                      <div className="overflow-hidden rounded-2xl border border-teal-200 bg-teal-50/40 p-4 dark:border-teal-500/35 dark:bg-teal-950/35">
                        <div className="grid items-center gap-4 sm:grid-cols-12">
                          <div className="sm:col-span-7">
                            <div className="flex items-center gap-3">
                              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-teal-700 font-display text-sm font-bold text-white shadow-xs">
                                {regAvatarDataUrl ? (
                                  <img
                                    src={regAvatarDataUrl}
                                    alt={regName}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  previewInitials
                                )}
                              </div>
                              <div className="min-w-0">
                                <span className="inline-flex items-center gap-1 rounded-full bg-teal-600 px-2.5 py-0.5 font-game text-[10px] font-bold uppercase tracking-wider text-white">
                                  Lv 1 · Rookie Explorer
                                </span>
                                <h3 className="mt-1 truncate font-display text-lg font-bold text-slate-900 dark:text-white">
                                  {regCallsign.trim() || regName.trim() || 'New Hero'}
                                </h3>
                                <p className="truncate text-xs text-slate-600 dark:text-slate-300">
                                  {regGradeOrCred || 'Student Explorer'}
                                  {regSchool.trim() ? ` · ${regSchool.trim()}` : ''}
                                </p>
                              </div>
                            </div>

                            {regHeroMotto.trim() && (
                              <p className="mt-3 rounded-xl border border-teal-200/80 bg-white/80 px-3 py-2 text-xs italic text-slate-700 dark:border-teal-500/35 dark:bg-slate-800/90 dark:text-slate-100">
                                &ldquo;{regHeroMotto.trim()}&rdquo;
                              </p>
                            )}

                            <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-semibold">
                              <span className="rounded-full bg-white px-2.5 py-1 text-teal-800 ring-1 ring-teal-200 dark:bg-slate-800/90 dark:text-teal-200 dark:ring-teal-500/40">
                                Starting XP: 0
                              </span>
                              <span className="rounded-full bg-amber-50 px-2.5 py-1 text-amber-900 ring-1 ring-amber-200 dark:bg-amber-500/20 dark:text-amber-200 dark:ring-amber-500/40">
                                Starter Coins: 25
                              </span>
                              <span className="rounded-full bg-white px-2.5 py-1 text-slate-700 ring-1 ring-slate-200 dark:bg-slate-800/90 dark:text-slate-200 dark:ring-slate-600">
                                First Zone: Origin Camp
                              </span>
                            </div>
                          </div>

                          <div className="sm:col-span-5">
                            <div className="overflow-hidden rounded-xl border border-teal-200/80 bg-white dark:border-teal-500/35 dark:bg-slate-900">
                              <Suspense
                                fallback={
                                  <div className="flex h-36 items-center justify-center text-xs text-teal-600 dark:text-teal-300">
                                    Warming Owl Egg...
                                  </div>
                                }
                              >
                                <OwlEvolution3D
                                  level={1}
                                  mode="card"
                                  showBadge={false}
                                  isolateCurrentStage
                                  reducedMotion={reducedMotion3D}
                                  className={reducedMotion3D ? 'w-full' : 'h-36 w-full'}
                                />
                              </Suspense>
                            </div>
                            <p className="mt-1.5 text-center font-game text-[10px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                              Phase 1 Egg · {regCompanionName.trim() || 'Dr. Hoot'}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => setCreateStep(2)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" />
                          Edit Look
                        </button>
                        <button
                          type="submit"
                          className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3 font-game text-xs font-bold uppercase tracking-wider text-white shadow-sm transition ${primaryButtonColor}`}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Start My Career Buddy Adventure</span>
                        </button>
                      </div>
                    </div>
                  )}
                </form>
              ) : authTab === 'register' && authRole === 'doctor' ? (
                <form onSubmit={handleAuthSubmit} className="mt-5 space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        Full Name
                      </span>
                      <input
                        type="text"
                        required
                        value={regName}
                        onChange={(event) => setRegName(event.target.value)}
                        placeholder="e.g., Dr. Priya Patel"
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-teal-400 dark:focus:bg-slate-800"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        Email Address
                      </span>
                      <input
                        type="email"
                        required
                        value={regEmail}
                        onChange={(event) => setRegEmail(event.target.value)}
                        placeholder="doctor@clinic.edu"
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-teal-400 dark:focus:bg-slate-800"
                      />
                    </label>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        Clinical Credential
                      </span>
                      <input
                        type="text"
                        value={regGradeOrCred}
                        onChange={(event) => setRegGradeOrCred(event.target.value)}
                        placeholder="Clinical Career Mentor, Ed.D."
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-teal-400 dark:focus:bg-slate-800"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        Password
                      </span>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={regPassword}
                        onChange={(event) => setRegPassword(event.target.value)}
                        placeholder="Create a secure password"
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-teal-400 dark:focus:bg-slate-800"
                      />
                    </label>
                  </div>
                  <button
                    type="submit"
                    className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-sm transition ${primaryButtonColor}`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Create Career Doctor Account &amp; Enter Console
                  </button>
                </form>
              ) : (
                <div className="mt-5 space-y-5">
                  <form onSubmit={handleAuthSubmit} className="space-y-4">
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        Email Address
                      </span>
                      <input
                        type="email"
                        required
                        value={loginEmail}
                        onChange={(event) => setLoginEmail(event.target.value)}
                        placeholder="you@school.edu"
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-teal-400 dark:focus:bg-slate-800"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        Password
                      </span>
                      <input
                        type="password"
                        required
                        value={loginPassword}
                        onChange={(event) => setLoginPassword(event.target.value)}
                        placeholder="Enter your password"
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-teal-400 dark:focus:bg-slate-800"
                      />
                    </label>
                    <button
                      type="submit"
                      className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-sm transition ${primaryButtonColor}`}
                    >
                      Sign In as {authRole === 'doctor' ? 'Career Doctor' : 'Student Hero'}
                    </button>
                  </form>

                  {/* Demo Hero Quick Showcase (kept separate from fresh Level 1 saves) */}
                  <div className="rounded-2xl border border-teal-200 bg-teal-50/50 p-4 dark:border-teal-500/35 dark:bg-teal-950/35">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-game text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                          Interactive Mid-Quest Showcase
                        </p>
                        <p className="mt-0.5 text-xs font-semibold text-slate-800 dark:text-white">
                          Continue Demo Hero (Alex · Level 4 Mid-Quest)
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-300">
                          Explore a pre-populated career record without altering a fresh student profile.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={loadDemoHeroAccount}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-teal-300 bg-white px-3.5 py-2 font-game text-xs font-bold text-teal-800 shadow-2xs transition hover:bg-teal-50 dark:border-teal-500/45 dark:bg-slate-800 dark:text-teal-200 dark:hover:bg-teal-500/20"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        Launch Demo Hero
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white px-4 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-400">
        Career Buddy RPG · AI Career Doctor Guided Mentorship
      </footer>
      {registrationInProgress && (
        <RegistrationLoader
          onComplete={completeRegistration}
          steps={authRole === 'learner' ? RPG_LAUNCH_STEPS : undefined}
        />
      )}
    </div>
  );
};
