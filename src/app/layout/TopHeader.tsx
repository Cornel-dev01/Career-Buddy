import React, { useState } from 'react';
import {
  Stethoscope,
  RotateCcw,
  Menu,
  X,
  Check,
  ShieldCheck,
  Home,
} from 'lucide-react';
import { useMockStore } from '../../shared/store/mockStore';
import { MomentumStatusWidget } from '../../shared/components/MomentumStatusWidget';

interface TopHeaderProps {
  mobileNavOpen: boolean;
  onToggleMobileNav: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  mobileNavOpen,
  onToggleMobileNav,
}) => {
  const { role, setActiveSection, ecr, resetDemoData } = useMockStore();
  const [justReset, setJustReset] = useState(false);

  const handleReset = () => {
    resetDemoData();
    setJustReset(true);
    window.setTimeout(() => setJustReset(false), 2000);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand + Mobile Nav Trigger */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleMobileNav}
            aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-100 lg:hidden"
          >
            {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('home')}
            className="flex items-center gap-3 text-left transition hover:opacity-85"
            title="Return to Official Home Page"
          >
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl shadow-sm transition-colors ${
                role === 'doctor'
                  ? 'bg-indigo-700 text-white'
                  : 'bg-teal-700 text-white'
              }`}
            >
              <Stethoscope className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                  Career Doctor
                </span>
                <span className="hidden rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-800 sm:inline-flex">
                  Clinical LMS
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Electronic Career Record · {ecr.learner.ecrCode}
              </p>
            </div>
          </button>
        </div>

        {/* Workspace controls */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          {role === 'learner' && <MomentumStatusWidget variant="compact" />}

          <button
            type="button"
            onClick={() => setActiveSection('home')}
            title="Official Home Page"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-white hover:text-teal-800"
          >
            <Home className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Home</span>
          </button>

          {/* Reset Demo Data */}
          <button
            type="button"
            onClick={handleReset}
            title="Restore initial mock ECR state, points, badges, and clear localStorage changes"
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              justReset
                ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                : 'border-slate-200 bg-white text-slate-700 hover:border-amber-300 hover:bg-amber-50/70 hover:text-amber-900'
            }`}
          >
            {justReset ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>Demo Reset!</span>
              </>
            ) : (
              <>
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Reset Demo Data</span>
                <span className="sm:hidden">Reset</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Role Context Bar */}
      <div
        className={`border-t px-4 py-1.5 text-xs transition-colors sm:px-6 ${
          role === 'doctor'
            ? 'border-indigo-100 bg-indigo-50/80 text-indigo-900'
            : 'border-teal-100 bg-teal-50/70 text-teal-900'
        }`}
      >
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            {role === 'doctor' ? (
              <span>
                <strong>Clinical Mentor Mode ({ecr.learner.mentorName}):</strong> Viewing{' '}
                {ecr.learner.name}&apos;s full Electronic Career Record including private{' '}
                <span className="underline decoration-indigo-300 underline-offset-2">
                  Clinical Notes &amp; Risk Flags
                </span>
                .
              </span>
            ) : (
              <span>
                <strong>Learner Workspace ({ecr.learner.preferredName}, {ecr.learner.grade}):</strong>{' '}
                Calm, self-paced career mentorship with {ecr.learner.mentorName}. All progress saves automatically.
              </span>
            )}
          </div>
          <span className="hidden text-[11px] opacity-75 md:inline">
            {ecr.learner.academicTerm}
          </span>
        </div>
      </div>
    </header>
  );
};
