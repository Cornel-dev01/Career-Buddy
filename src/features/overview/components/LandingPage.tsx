import React, { useState } from 'react';
import {
  ArrowRight,
  GraduationCap,
  LockKeyhole,
  Stethoscope,
  UserRoundCheck,
} from 'lucide-react';
import OrbitalCards from '../../../shared/components/OrbitalCards/OrbitalCards';
import { UserRole } from '../../../shared/types/ecr';
import { RegistrationLoader } from '../../../shared/components/RegistrationLoader/RegistrationLoader';

interface LandingPageProps {
  onEnter: (role: UserRole) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onEnter }) => {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('register');
  const [selectedRole, setSelectedRole] = useState<UserRole>('learner');
  const [registrationInProgress, setRegistrationInProgress] = useState(false);

  const handleAuthSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (authMode === 'register') {
      setRegistrationInProgress(true);
      return;
    }
    onEnter(selectedRole);
  };

  return (
    <div className="min-h-screen bg-[var(--cb-bg)] text-[var(--cb-text)]">
      <header className="relative z-20 border-b border-slate-200/80 bg-white/95">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-5 py-4 sm:px-8">
          <a href="/" className="flex items-center gap-3" aria-label="Career Buddy home">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm">
              <Stethoscope className="h-5 w-5" />
            </span>
            <span>
              <span className="block font-display text-base font-bold leading-tight sm:text-lg">
                Career Buddy
              </span>
              <span className="block text-xs text-slate-500">Clinical Career LMS</span>
            </span>
          </a>
          <button
            type="button"
            onClick={() => onEnter('learner')}
            className="inline-flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm font-semibold text-teal-800 transition hover:bg-teal-100"
          >
            Explore workspace
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </header>

      <main>
        <section className="mx-auto flex min-h-[calc(100vh-73px)] max-w-6xl items-center px-5 py-16 sm:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <p className="inline-flex rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-teal-800">
              A clearer path, one calm step at a time
            </p>
            <h1 className="mt-6 font-display text-4xl font-bold leading-[1.08] tracking-tight text-slate-900 sm:text-6xl">
              Build a career you understand, choose, and grow into.
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">
              Career Buddy combines career counselling, structured subject guidance,
              a living roadmap, and real mentor check-ins in one private learning record.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => onEnter('learner')}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-teal-800"
              >
                <GraduationCap className="h-4 w-4" />
                Start as a learner
              </button>
              <button
                type="button"
                onClick={() => onEnter('doctor')}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-800 shadow-xs transition hover:border-indigo-300 hover:text-indigo-800"
              >
                <UserRoundCheck className="h-4 w-4" />
                Enter doctor workspace
              </button>
            </div>
          </div>
        </section>

        <OrbitalCards />

        <section className="border-t border-slate-200 bg-white px-5 py-16 sm:px-8 sm:py-20">
          <div className="mx-auto grid max-w-5xl items-start gap-8 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-700">
                Join the platform
              </p>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900">
                {authMode === 'register'
                  ? 'Create your Career Buddy account'
                  : 'Welcome back'}
              </h2>
              <p className="mt-4 max-w-md text-sm leading-6 text-slate-600">
                Choose your role and continue to the demo workspace. Your career record
                and progress are saved automatically on this device.
              </p>
            </div>

            <form
              onSubmit={handleAuthSubmit}
              className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 shadow-sm sm:p-6"
            >
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-200/60 p-1">
                <button
                  type="button"
                  onClick={() => setAuthMode('register')}
                  className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                    authMode === 'register'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600'
                  }`}
                >
                  Register
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode('login')}
                  className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                    authMode === 'login'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600'
                  }`}
                >
                  Login
                </button>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedRole('learner')}
                  className={`rounded-xl border p-3 text-left transition ${
                    selectedRole === 'learner'
                      ? 'border-teal-300 bg-teal-50 text-teal-950'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  <GraduationCap className="h-5 w-5" />
                  <span className="mt-2 block text-sm font-bold">Learner</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedRole('doctor')}
                  className={`rounded-xl border p-3 text-left transition ${
                    selectedRole === 'doctor'
                      ? 'border-indigo-300 bg-indigo-50 text-indigo-950'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  <UserRoundCheck className="h-5 w-5" />
                  <span className="mt-2 block text-sm font-bold">Career Doctor</span>
                </button>
              </div>

              {authMode === 'register' && (
                <label className="mt-4 block">
                  <span className="text-xs font-semibold text-slate-700">Full name</span>
                  <input
                    type="text"
                    placeholder="Alex Mokoena"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
                  />
                </label>
              )}
              <label className="mt-4 block">
                <span className="text-xs font-semibold text-slate-700">Email</span>
                <input
                  type="email"
                  required
                  placeholder="you@example.com"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
                />
              </label>
              <label className="mt-4 block">
                <span className="text-xs font-semibold text-slate-700">Password</span>
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="At least 6 characters"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
                />
              </label>

              <button
                type="submit"
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-teal-800"
              >
                <LockKeyhole className="h-4 w-4" />
                {authMode === 'register' ? 'Register & continue' : 'Login & enter'}
              </button>
            </form>
          </div>
        </section>
      </main>
      {registrationInProgress && (
        <RegistrationLoader onComplete={() => onEnter(selectedRole)} />
      )}
    </div>
  );
};
