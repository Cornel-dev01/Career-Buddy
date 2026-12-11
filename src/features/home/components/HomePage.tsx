import React, { Suspense, useCallback, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Gamepad2,
  GraduationCap,
  HeartPulse,
  LockKeyhole,
  Sparkles,
} from 'lucide-react';
import OrbitalCards from '../../../shared/components/OrbitalCards/OrbitalCards';
import { useMockStore } from '../../../shared/store/mockStore';
import { UserRole } from '../../../shared/types/ecr';
import { RegistrationLoader } from '../../../shared/components/RegistrationLoader/RegistrationLoader';

const OwlEvolution3D = React.lazy(() =>
  import('../../../shared/components/three/OwlEvolution3D').then((m) => ({
    default: m.OwlEvolution3D,
  }))
);

export const HomePage: React.FC = () => {
  const { loginAccount, registerAccount, rewards } = useMockStore();
  const reducedMotion3D = rewards?.reducedMotion3D ?? false;
  const primaryButtonColor = 'bg-teal-600 hover:bg-teal-700';
  const [authTab, setAuthTab] = useState<'register' | 'login'>('register');
  const [authRole, setAuthRole] = useState<UserRole>('learner');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regGradeOrCred, setRegGradeOrCred] = useState('Grade ');
  const [regSchool, setRegSchool] = useState('Willowridge STEM & Arts High');
  const [regPassword, setRegPassword] = useState('');
  const [loginEmail, setLoginEmail] = useState('alex.mokoena@willowridge.edu');
  const [loginPassword, setLoginPassword] = useState('••••••••');
  const [registrationInProgress, setRegistrationInProgress] = useState(false);

  const handleRoleSelection = (selectedRole: UserRole) => {
    if (selectedRole === authRole) return;
    setAuthRole(selectedRole);
    setRegGradeOrCred(
      selectedRole === 'learner' ? 'Grade ' : 'Clinical Career Mentor, Ed.D.'
    );
  };

  const handleAuthSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (authTab === 'register') {
      if (!regName.trim() || !regEmail.trim()) return;
      setRegistrationInProgress(true);
      return;
    }

    loginAccount({
      email: loginEmail,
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
    });
  }, [
    authRole,
    regEmail,
    regGradeOrCred,
    regName,
    regSchool,
    registerAccount,
  ]);

  return (
    <div className="min-h-screen bg-[var(--cb-bg)] text-[var(--cb-text)]">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="flex w-full items-center justify-between gap-2.5 px-4 py-3 sm:gap-4 sm:px-6 sm:py-3.5 lg:px-10 xl:px-14">
          <a href="/" className="flex min-w-0 items-center gap-2.5 sm:gap-3" aria-label="Career Buddy home">
            <span className="h-9 w-9 shrink-0 overflow-hidden rounded-xl border border-teal-200 bg-white shadow-xs sm:h-10 sm:w-10">
              <img
                src="/logo/owl-doctor.svg"
                alt=""
                className="h-full w-full object-contain"
              />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-display text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                Career Buddy
              </span>
              <span className="block truncate font-game text-[10px] uppercase tracking-wider text-teal-700 sm:text-[11px]">
                Career Quest · Mentorship RPG
              </span>
            </span>
          </a>
          <nav className="hidden items-center gap-6 text-xs font-semibold text-slate-600 sm:flex">
            <a href="#method" className="transition hover:text-teal-700">
              The Method
            </a>
            <a href="#journey" className="transition hover:text-teal-700">
              Quest Map
            </a>
            <a href="#auth" className="transition hover:text-teal-700">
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
              <span className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 font-game text-[11px] font-bold uppercase tracking-wider text-teal-800 sm:px-3.5 sm:text-xs">
                <Gamepad2 className="h-3.5 w-3.5 shrink-0" />
                Level Up Your Future · Career Quest LMS
              </span>
              <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl lg:leading-[1.1]">
                Build a career you{' '}
                <span className="bg-gradient-to-r from-teal-500 via-cyan-500 to-amber-500 bg-clip-text text-transparent">
                  explore, master, and level up
                </span>{' '}
                into.
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
                Explore interactive {reducedMotion3D ? '2D' : '3D'} worlds, earn XP and Career Coins,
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
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 pt-1 text-xs font-medium text-slate-600 sm:gap-x-6 sm:gap-y-3">
                <span className="inline-flex items-center gap-1.5">
                  <HeartPulse className="h-4 w-4 text-teal-500" />
                  RPG Emotional Stats
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-cyan-500" />
                  {reducedMotion3D ? 'Interactive 2D Quests' : 'Interactive 3D Worlds'}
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
                    <p className="mt-0.5 text-sm font-semibold text-slate-900">
                      {reducedMotion3D ? 'Your Career Quest Buddy' : 'Your 3D Career Quest Buddy'}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full border border-teal-300/60 bg-teal-50 px-3 py-1 font-game text-xs font-bold text-teal-700 dark:border-teal-500/40 dark:text-teal-300">
                    Grades 4–12
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-2 sm:p-2.5">
                    <p className="font-game font-bold text-teal-600 dark:text-teal-400">01. Map</p>
                    <p className="mt-0.5 text-[11px] text-slate-600">Know yourself</p>
                  </div>
                  <div className="rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-2 sm:p-2.5">
                    <p className="font-game font-bold text-cyan-600 dark:text-cyan-400">02. Explore</p>
                    <p className="mt-0.5 text-[11px] text-slate-600">
                      {reducedMotion3D ? 'Try fun paths' : 'Try 3D paths'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-2 sm:p-2.5">
                    <p className="font-game font-bold text-amber-600 dark:text-amber-400">03. Grow</p>
                    <p className="mt-0.5 text-[11px] text-slate-600">Earn trophies</p>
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
            simple2D={reducedMotion3D}
          />
        </section>

        <section
          id="auth"
          className="mx-auto flex w-full max-w-[1760px] items-center px-4 py-10 sm:px-6 sm:py-12 lg:min-h-[calc(100vh-140px)] lg:px-10 lg:py-16 xl:px-14"
        >
          <div className="grid w-full items-center gap-8 sm:gap-10 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
                <LockKeyhole className="h-3.5 w-3.5" />
                Get Started in Seconds
              </span>
              <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900">
                Start your Electronic Career Record or sign in to continue.
              </h2>
              <p className="text-sm leading-relaxed text-slate-600">
                Create your personalized workspace or sign in to continue to
                your saved career record.
              </p>
              <div className="space-y-3 pt-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                  <p className="font-display text-sm font-bold text-slate-900">
                    Five-stage Electronic Career Record
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    Discovery, diagnosis, a living learning plan, check-ins, and
                    a graduation toolkit in one workspace.
                  </p>
                </div>
                <div className="rounded-2xl border border-teal-200 bg-teal-50/50 p-4">
                  <p className="font-semibold text-teal-950">
                    {authRole === 'doctor' ? 'Career Doctor account' : 'Learner account'}
                  </p>
                  <p className="mt-1 text-xs text-teal-900/80">
                    Your workspace will open with the role selected in the form.
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:rounded-3xl sm:p-8 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1">
                  <button
                    type="button"
                    onClick={() => setAuthTab('register')}
                    className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                      authTab === 'register'
                        ? `${primaryButtonColor} text-white shadow-xs`
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Register Account
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthTab('login')}
                    className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                      authTab === 'login'
                        ? `${primaryButtonColor} text-white shadow-xs`
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Sign In
                  </button>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs">
                  <span className="font-medium text-slate-500">Role:</span>
                  <button
                    type="button"
                    onClick={() => handleRoleSelection('learner')}
                    className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                      authRole === 'learner'
                        ? 'bg-teal-700 text-white shadow-xs'
                        : 'text-slate-500 hover:bg-teal-50 hover:text-teal-800'
                    }`}
                  >
                    Learner
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRoleSelection('doctor')}
                    className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                      authRole === 'doctor'
                        ? 'bg-teal-700 text-white shadow-xs'
                        : 'text-slate-500 hover:bg-teal-50 hover:text-teal-800'
                    }`}
                  >
                    Career Doctor
                  </button>
                </span>
              </div>

              {authTab === 'register' ? (
                <form onSubmit={handleAuthSubmit} className="mt-5 space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">
                        Full Name
                      </span>
                      <input
                        type="text"
                        required
                        value={regName}
                        onChange={(event) => setRegName(event.target.value)}
                        placeholder={
                          authRole === 'learner'
                            ? 'e.g., Jordan Nkosi'
                            : 'e.g., Dr. Priya Patel'
                        }
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">
                        Email Address
                      </span>
                      <input
                        type="email"
                        required
                        value={regEmail}
                        onChange={(event) => setRegEmail(event.target.value)}
                        placeholder="you@school.edu"
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white"
                      />
                    </label>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">
                        {authRole === 'learner' ? 'Current Grade' : 'Clinical Credential'}
                      </span>
                      <input
                        type="text"
                        value={regGradeOrCred}
                        onChange={(event) => setRegGradeOrCred(event.target.value)}
                        placeholder={
                          authRole === 'learner'
                            ? 'e.g., Grade 10'
                            : 'Clinical Career Mentor, Ed.D.'
                        }
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white"
                      />
                    </label>
                    {authRole === 'learner' ? (
                      <label className="block">
                        <span className="text-xs font-semibold text-slate-700">
                          High School
                        </span>
                        <input
                          type="text"
                          value={regSchool}
                          onChange={(event) => setRegSchool(event.target.value)}
                          className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white"
                        />
                      </label>
                    ) : (
                      <label className="block">
                        <span className="text-xs font-semibold text-slate-700">
                          Password
                        </span>
                        <input
                          type="password"
                          required
                          minLength={6}
                          value={regPassword}
                          onChange={(event) => setRegPassword(event.target.value)}
                          placeholder="Create a secure password"
                          className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white"
                        />
                      </label>
                    )}
                  </div>

                  {authRole === 'learner' && (
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">
                        Password
                      </span>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={regPassword}
                        onChange={(event) => setRegPassword(event.target.value)}
                        placeholder="Create a secure password"
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white"
                      />
                    </label>
                  )}

                  <button
                    type="submit"
                    className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-sm transition ${primaryButtonColor}`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Create {authRole === 'doctor' ? 'Career Doctor' : 'Learner'} Account &amp; Enter LMS
                  </button>
                </form>
              ) : (
                <form onSubmit={handleAuthSubmit} className="mt-5 space-y-4">
                  <label className="block">
                    <span className="text-xs font-semibold text-slate-700">
                      Email Address
                    </span>
                    <input
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(event) => setLoginEmail(event.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-semibold text-slate-700">
                      Password
                    </span>
                    <input
                      type="password"
                      required
                      value={loginPassword}
                      onChange={(event) => setLoginPassword(event.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white"
                    />
                  </label>
                  <button
                    type="submit"
                    className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-sm transition ${primaryButtonColor}`}
                  >
                    Sign In as {authRole === 'doctor' ? 'Career Doctor' : 'Learner'}
                  </button>
                </form>
              )}
              <p className="mt-4 text-xs text-slate-500">
                Nothing to see here 😭😊..
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white px-4 py-6 text-center text-xs text-slate-500">
        Career Buddy Clinical LMS · Personalized career mentorship
      </footer>
      {registrationInProgress && (
        <RegistrationLoader onComplete={completeRegistration} />
      )}
    </div>
  );
};
