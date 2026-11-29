import React, { useCallback, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  GraduationCap,
  HeartPulse,
  LockKeyhole,
  ShieldCheck,
} from 'lucide-react';
import OrbitalCards from '../../../shared/components/OrbitalCards/OrbitalCards';
import { useMockStore } from '../../../shared/store/mockStore';
import { UserRole } from '../../../shared/types/ecr';
import { RegistrationLoader } from '../../../shared/components/RegistrationLoader/RegistrationLoader';

const stages = [
  {
    step: '01',
    title: 'Discovery Intake',
    description: 'Map interests, strengths, and confidence without exam stress.',
  },
  {
    step: '02',
    title: 'Possibility Diagnosis',
    description: 'Explore matched career paths through practical micro-tasks.',
  },
  {
    step: '03',
    title: 'Living Growth Plan',
    description: 'Build a 12-month learning plan with subject guidance.',
  },
  {
    step: '04',
    title: 'Monthly Check-Ins',
    description: 'Review progress and adjust the plan with a mentor.',
  },
  {
    step: '05',
    title: 'Graduation Toolkit',
    description: 'Bring together projects, a CV, and bursary opportunities.',
  },
];

export const HomePage: React.FC = () => {
  const { loginAccount, registerAccount } = useMockStore();
  const primaryButtonColor = 'bg-teal-700 hover:bg-teal-800';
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
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <a href="/" className="flex items-center gap-3" aria-label="Career Buddy home">
            <span className="h-10 w-10 overflow-hidden rounded-xl border border-teal-200 bg-white shadow-xs">
              <img
                src="/logo/owl-doctor.png"
                alt=""
                className="h-full w-full object-contain"
              />
            </span>
            <span>
              <span className="block font-display text-lg font-bold tracking-tight text-slate-900">
                Career Buddy
              </span>
              <span className="block text-[11px] text-slate-500">
                Personalized Mentorship for High Schoolers
              </span>
            </span>
          </a>
          <nav className="hidden items-center gap-6 text-xs font-semibold text-slate-600 sm:flex">
            <a href="#method" className="transition hover:text-teal-700">
              The Method
            </a>
            <a href="#journey" className="transition hover:text-teal-700">
              The ECR Journey
            </a>
            <a href="#auth" className="transition hover:text-teal-700">
              Register / Sign In
            </a>
          </nav>
          <a
            href="#auth"
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-800"
          >
            Register / Sign In
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:py-16">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1 text-xs font-semibold text-teal-800">
                <HeartPulse className="h-3.5 w-3.5" />
                A clearer path, one calm step at a time
              </span>
              <h1 className="font-display text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:leading-[1.1]">
                Build a career you understand, choose, and grow into.
              </h1>
              <p className="max-w-2xl text-base leading-relaxed text-slate-600">
                Explore career possibilities, connect school subjects to future
                goals, and follow a living learning plan with regular mentor
                check-ins.
              </p>
              <a
                href="#auth"
                className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800"
              >
                <GraduationCap className="h-4 w-4" />
                Create Account or Sign In
                <ArrowRight className="h-4 w-4" />
              </a>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-1 text-xs font-medium text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <HeartPulse className="h-4 w-4 text-teal-700" />
                  Emotional mapping
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-teal-700" />
                  Personal learning record
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Award className="h-4 w-4 text-amber-600" />
                  Milestones and growth
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div
                id="journey"
                className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                      Electronic Career Record
                    </p>
                    <h2 className="mt-0.5 font-display text-lg font-bold text-slate-900">
                      A five-stage learning journey
                    </h2>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                    Grade 9–12
                  </span>
                </div>
                <div className="mt-4 space-y-3 text-xs">
                  {stages.map((stage) => (
                    <div
                      key={stage.step}
                      className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/80 p-3"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-teal-700 font-display text-xs font-bold text-white">
                        {stage.step}
                      </span>
                      <div>
                        <p className="font-display font-bold text-slate-900">
                          {stage.title}
                        </p>
                        <p className="text-slate-600">{stage.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="method" aria-label="The Career Buddy Method">
          <OrbitalCards
            eyebrow="The Career Buddy Method"
            headline="Turning career uncertainty into a clear, living learning roadmap."
            cardCount={6}
            background="#f8fafc"
            card="#ffffff"
            ink="#0f172a"
          />
        </section>

        <section
          id="auth"
          className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6 lg:py-20"
        >
          <div className="grid items-start gap-8 lg:grid-cols-12">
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

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:col-span-7">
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
