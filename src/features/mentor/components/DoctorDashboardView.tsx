import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  Compass,
  HeartPulse,
  Inbox,
  Layers,
  Lock,
  MessageSquare,
  Stethoscope,
  Users,
} from 'lucide-react';
import { usePwa } from '../../../shared/pwa';
import { computeEcrMetrics, useMockStore } from '../../../shared/store/mockStore';
import { ECRStageId, MentorHandoffStatus } from '../../../shared/types/ecr';
import { StatusBadge } from '../../../shared/components/StatusBadge';

type MobileMentorTab = 'requests' | 'students' | 'stages';

const REQUEST_STATUS_META: Record<
  MentorHandoffStatus,
  { label: string; classes: string }
> = {
  pending: {
    label: 'Awaiting Reply',
    classes:
      'border-amber-300/70 bg-amber-50 text-amber-900 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200',
  },
  in_conversation: {
    label: 'In Conversation',
    classes:
      'border-teal-300/70 bg-teal-50 text-teal-900 dark:border-teal-400/35 dark:bg-teal-500/15 dark:text-teal-200',
  },
  scheduled: {
    label: 'Scheduled',
    classes:
      'border-emerald-300/70 bg-emerald-50 text-emerald-900 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200',
  },
  resolved: {
    label: 'Resolved',
    classes:
      'border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-[var(--cb-text-muted)]',
  },
};

export const DoctorDashboardView: React.FC = () => {
  const {
    ecr,
    mentorProfile,
    mentorCaseload,
    mentorRequests,
    selectCaseloadStudent,
    setActiveSection,
  } = useMockStore();
  const { isPwaMode } = usePwa();

  const [mobileTab, setMobileTab] = useState<MobileMentorTab>('requests');

  const metrics = computeEcrMetrics(ecr);
  const caseload = mentorCaseload ?? [];
  const requests = mentorRequests ?? [];

  const pendingRequests = requests.filter(
    (r) => r.status === 'pending' || r.status === 'in_conversation'
  );
  const scheduledCount = requests.filter((r) => r.status === 'scheduled').length;
  const watchNotesCount = caseload.reduce((sum, entry) => {
    const flagged = entry.ecr.discovery.privateClinicalNotes.filter(
      (n) => n.riskTag === 'watch' || n.riskTag === 'moderate'
    ).length;
    return sum + flagged;
  }, 0);

  const stageCards: {
    id: ECRStageId;
    step: string;
    title: string;
    status: 'completed' | 'in_progress' | 'not_started';
    highlight: string;
    detail: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: 'discovery',
      step: 'Stage 1',
      title: 'Discovery & Intake',
      status: ecr.discovery.status,
      highlight: `Conf ${ecr.discovery.emotionalMapping.confidenceLevel}/10 · Anx ${ecr.discovery.emotionalMapping.anxietyLevel}/10`,
      detail: 'Review interests, emotional baseline, AI handoffs, and private clinical notes.',
      icon: HeartPulse,
    },
    {
      id: 'diagnosis',
      step: 'Stage 2',
      title: 'Career Prescriptions',
      status: ecr.diagnosis.status,
      highlight: `${ecr.diagnosis.reports.length} paths · ${metrics.completedMicroTasks}/${metrics.totalMicroTasks} tasks`,
      detail: 'Curate 3–5 matched career paths, tailor fit rationale, and assign micro-tasks.',
      icon: Compass,
    },
    {
      id: 'curriculum',
      step: 'Stage 3',
      title: 'Learning Plan & Subjects',
      status: ecr.curriculum.status,
      highlight: `${metrics.curriculumPercent}% plan progress`,
      detail: 'Inspect course modules, 1-year roadmap milestones, and school subject fit.',
      icon: BookOpenCheck,
    },
    {
      id: 'checkins',
      step: 'Stage 4',
      title: 'Check-Ins & Notes',
      status: ecr.checkins.status,
      highlight: ecr.checkins.nextScheduledSession.date
        ? `Next: ${ecr.checkins.nextScheduledSession.date}`
        : 'Schedule next session',
      detail: 'Auto-built 30-min session agenda, roadmap course correction, and clinical logs.',
      icon: CalendarClock,
    },
    {
      id: 'graduation',
      step: 'Stage 5',
      title: 'Outcomes, Portfolio & CV',
      status: ecr.graduation.status,
      highlight: `${ecr.graduation.portfolioItems.length} builds · ${ecr.graduation.careerToolkit.bursaryMatches.length} opps`,
      detail: 'Review emotional trends, reflections, student portfolio, and printable Career CV.',
      icon: Award,
    },
  ];

  const handleOpenRequest = (studentId: string) => {
    selectCaseloadStudent(studentId);
    setActiveSection('inbox');
  };

  // Show the compact mobile-native segmented layout below lg OR whenever mobile app mode is active
  const mobileLayoutClass = isPwaMode ? 'block' : 'lg:hidden';
  const desktopLayoutClass = isPwaMode ? 'hidden' : 'hidden lg:block';

  const renderRequestCards = (compact: boolean) => (
    <div className={compact ? 'space-y-2.5' : 'mt-4 space-y-3'}>
      {requests.map((req) => {
        const badge = REQUEST_STATUS_META[req.status];
        return (
          <div
            key={req.id}
            className={`min-w-0 rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] ${
              compact ? 'p-3.5' : 'p-4'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-700 font-display text-xs font-bold text-white sm:h-10 sm:w-10">
                  {req.avatarInitials}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-bold text-[var(--cb-text)]">
                    {req.studentName}{' '}
                    <span className="font-sans text-xs font-medium text-[var(--cb-text-muted)]">
                      · {req.grade}
                    </span>
                  </p>
                  <p className="truncate text-[11px] text-[var(--cb-text-muted)]">
                    {req.school} · {req.requestedAt}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {req.priority === 'attention' && req.status !== 'resolved' && (
                  <span className="rounded-full border border-rose-300/70 bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-800 dark:border-rose-400/35 dark:bg-rose-500/15 dark:text-rose-200">
                    Priority
                  </span>
                )}
                <span
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold sm:text-[11px] ${badge.classes}`}
                >
                  {badge.label}
                </span>
              </div>
            </div>

            <p className="mt-2.5 text-[13px] font-semibold leading-snug text-[var(--cb-text)] sm:text-sm">
              {req.topic}
            </p>
            <p
              className={`mt-1 text-xs leading-relaxed text-[var(--cb-text-muted)] ${
                compact ? 'line-clamp-2' : ''
              }`}
            >
              {req.reasonForHumanMentor}
            </p>

            <div className="mt-3 flex flex-col gap-2 border-t border-[var(--cb-border)] pt-2.5 sm:flex-row sm:items-center sm:justify-between">
              <span className="truncate text-[11px] font-medium text-[var(--cb-text-muted)]">
                Prefers <strong className="text-[var(--cb-text)]">{req.preferredMode}</strong>
                {req.scheduledSession
                  ? ` · ${req.scheduledSession.date}`
                  : ''}
              </span>
              <button
                type="button"
                onClick={() => handleOpenRequest(req.studentId)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-3.5 text-xs font-semibold text-white transition hover:bg-teal-800 ${
                  compact ? 'min-h-[42px] w-full sm:w-auto' : 'min-h-[36px] py-1.5'
                }`}
              >
                <span>Respond / Open</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );

  const renderCaseloadCards = (compact: boolean) => (
    <div className={compact ? 'space-y-2.5' : 'mt-4 space-y-2.5'}>
      {caseload.map((entry) => {
        const s = entry.ecr.learner;
        const em = entry.ecr.discovery.emotionalMapping;
        const m = computeEcrMetrics(entry.ecr);
        const isSelected = s.id === ecr.learner.id;
        return (
          <div
            key={entry.id}
            className={`min-w-0 rounded-2xl border transition ${
              isSelected
                ? 'border-teal-500 bg-teal-50/70 ring-1 ring-teal-500/30 dark:border-teal-400 dark:bg-teal-500/15'
                : 'border-[var(--cb-border)] bg-[var(--cb-surface-alt)] hover:border-teal-400/60'
            } ${compact ? 'p-3.5' : 'p-3.5'}`}
          >
            <button
              type="button"
              onClick={() => selectCaseloadStudent(entry.id)}
              aria-pressed={isSelected}
              className="flex w-full flex-col gap-2 text-left"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-xs font-bold text-white">
                    {s.avatarInitials}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-bold text-[var(--cb-text)]">
                      {s.name}
                    </p>
                    <p className="truncate text-xs text-[var(--cb-text-muted)]">
                      {s.grade} · {s.school}
                    </p>
                  </div>
                </div>
                {isSelected && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-teal-700 px-2 py-0.5 text-[10px] font-bold text-white">
                    <CheckCircle2 className="h-3 w-3" /> Active
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="rounded-lg bg-[var(--cb-surface)] px-2 py-0.5 font-semibold text-emerald-700 dark:text-emerald-300">
                  Conf {em.confidenceLevel}/10
                </span>
                <span className="rounded-lg bg-[var(--cb-surface)] px-2 py-0.5 font-semibold text-amber-700 dark:text-amber-300">
                  Anx {em.anxietyLevel}/10
                </span>
                <span className="rounded-lg bg-[var(--cb-surface)] px-2 py-0.5 font-medium text-[var(--cb-text-muted)]">
                  Plan {m.curriculumPercent}%
                </span>
              </div>
            </button>

            {compact && isSelected && (
              <div className="mt-2.5 flex items-center gap-2 border-t border-[var(--cb-border)] pt-2.5">
                <button
                  type="button"
                  onClick={() => setActiveSection('discovery')}
                  className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-3 text-xs font-semibold text-white transition hover:bg-teal-800"
                >
                  <span>Open Intake &amp; Notes</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setMobileTab('stages')}
                  className="inline-flex min-h-[38px] items-center justify-center rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] px-3 text-xs font-semibold text-[var(--cb-text)]"
                >
                  5 Stages
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Calm Mentor Welcome Banner (Compact on mobile, spacious on desktop) */}
      <section className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-4 shadow-2xs sm:p-6">
        <div className="flex flex-col justify-between gap-3.5 lg:flex-row lg:items-center">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-300/60 bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-800 sm:px-3 sm:py-1 sm:text-xs dark:border-teal-500/35 dark:bg-teal-500/15 dark:text-teal-200">
                <Stethoscope className="h-3.5 w-3.5" />
                Career Doctor Portal
              </span>
              <span className="hidden items-center gap-1 rounded-full border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-2.5 py-1 text-xs font-medium text-[var(--cb-text-muted)] sm:inline-flex">
                <Lock className="h-3 w-3 text-teal-600 dark:text-teal-400" />
                Private Notes Isolated
              </span>
            </div>
            <h1 className="truncate font-display text-lg font-bold tracking-tight text-[var(--cb-text)] sm:text-2xl lg:text-3xl">
              Welcome, {mentorProfile?.name || 'Career Mentor'}
            </h1>
            <p className="text-xs leading-relaxed text-[var(--cb-text-muted)] sm:max-w-2xl sm:text-sm">
              <span className="sm:hidden">
                Active student: <strong className="text-[var(--cb-text)]">{ecr.learner.name}</strong> ({ecr.learner.grade}) · {pendingRequests.length} open {pendingRequests.length === 1 ? 'request' : 'requests'}.
              </span>
              <span className="hidden sm:inline">
                Review students who requested to speak with a real mentor beyond Dr Who&apos;s-Who AI, reply directly, schedule 1-on-1 check-ins, and keep private clinical notes isolated from learner views.
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveSection('inbox')}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-800 sm:w-auto sm:px-5 sm:text-sm"
            >
              <Inbox className="h-4 w-4 shrink-0" />
              <span>
                Open Mentor Inbox
                {pendingRequests.length > 0 ? ` (${pendingRequests.length})` : ''}
              </span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </button>
          </div>
        </div>
      </section>

      {/* 4 Responsive KPI Summary Cards (Interactive shortcuts on mobile & desktop) */}
      <section
        aria-label="Caseload summary metrics"
        className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4"
      >
        <button
          type="button"
          onClick={() => setMobileTab('students')}
          className="min-w-0 rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-3 text-left shadow-2xs transition hover:border-teal-400 sm:p-4"
        >
          <div className="flex items-center justify-between gap-1.5 text-[11px] font-semibold text-[var(--cb-text-muted)] sm:text-xs">
            <span className="truncate">Caseload</span>
            <Users className="h-3.5 w-3.5 shrink-0 text-teal-600 sm:h-4 sm:w-4 dark:text-teal-400" />
          </div>
          <p className="mt-1.5 font-display text-xl font-bold text-[var(--cb-text)] sm:mt-2 sm:text-2xl">
            {caseload.length}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-[var(--cb-text-muted)] sm:text-xs">
            Assigned students
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('inbox')}
          className="min-w-0 rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-3 text-left shadow-2xs transition hover:border-teal-400 sm:p-4"
        >
          <div className="flex items-center justify-between gap-1.5 text-[11px] font-semibold text-[var(--cb-text-muted)] sm:text-xs">
            <span className="truncate">Open Requests</span>
            <MessageSquare className="h-3.5 w-3.5 shrink-0 text-amber-600 sm:h-4 sm:w-4 dark:text-amber-400" />
          </div>
          <p className="mt-1.5 font-display text-xl font-bold text-[var(--cb-text)] sm:mt-2 sm:text-2xl">
            {pendingRequests.length}
          </p>
          <p className="mt-0.5 truncate text-[11px] font-medium text-teal-700 sm:text-xs dark:text-teal-300">
            Mentor handoffs →
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('checkins')}
          className="min-w-0 rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-3 text-left shadow-2xs transition hover:border-teal-400 sm:p-4"
        >
          <div className="flex items-center justify-between gap-1.5 text-[11px] font-semibold text-[var(--cb-text-muted)] sm:text-xs">
            <span className="truncate">Booked</span>
            <CalendarClock className="h-3.5 w-3.5 shrink-0 text-emerald-600 sm:h-4 sm:w-4 dark:text-emerald-400" />
          </div>
          <p className="mt-1.5 font-display text-xl font-bold text-[var(--cb-text)] sm:mt-2 sm:text-2xl">
            {scheduledCount}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-[var(--cb-text-muted)] sm:text-xs">
            1-on-1 check-ins
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('discovery')}
          className="min-w-0 rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-3 text-left shadow-2xs transition hover:border-teal-400 sm:p-4"
        >
          <div className="flex items-center justify-between gap-1.5 text-[11px] font-semibold text-[var(--cb-text-muted)] sm:text-xs">
            <span className="truncate">Watch Flags</span>
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600 sm:h-4 sm:w-4 dark:text-amber-400" />
          </div>
          <p className="mt-1.5 font-display text-xl font-bold text-[var(--cb-text)] sm:mt-2 sm:text-2xl">
            {watchNotesCount}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-[var(--cb-text-muted)] sm:text-xs">
            Notes needing care
          </p>
        </button>
      </section>

      {/* ====================================================================
          MOBILE-ADAPTIVE WORKSPACE (< 1024px or Mobile App Mode)
          Quick-switch student strip + 3-tab progressive disclosure
         ==================================================================== */}
      <div className={`${mobileLayoutClass} space-y-3.5`}>
        {/* 1-Tap Horizontal Active Student Switcher Strip */}
        <section aria-label="Quick switch active student" className="min-w-0">
          <div className="mb-1.5 flex items-center justify-between gap-2 px-0.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--cb-text-muted)]">
              Active Student
            </span>
            <span className="truncate text-[11px] font-medium text-[var(--cb-text-muted)]">
              Conf {ecr.discovery.emotionalMapping.confidenceLevel}/10 · Anx{' '}
              {ecr.discovery.emotionalMapping.anxietyLevel}/10
            </span>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {caseload.map((entry) => {
              const s = entry.ecr.learner;
              const isSelected = s.id === ecr.learner.id;
              return (
                <button
                  key={`chip-${entry.id}`}
                  type="button"
                  onClick={() => selectCaseloadStudent(entry.id)}
                  aria-pressed={isSelected}
                  className={`flex min-h-[42px] shrink-0 items-center gap-2 rounded-2xl border px-3 py-1.5 text-left transition ${
                    isSelected
                      ? 'border-teal-600 bg-teal-700 text-white shadow-xs'
                      : 'border-[var(--cb-border)] bg-[var(--cb-surface)] text-[var(--cb-text)] hover:border-teal-400'
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : 'bg-teal-700 text-white'
                    }`}
                  >
                    {s.avatarInitials}
                  </span>
                  <span className="text-xs font-bold leading-tight">
                    {s.name.split(' ')[0]}
                    <span
                      className={`ml-1 text-[10px] font-medium ${
                        isSelected ? 'text-white/80' : 'text-[var(--cb-text-muted)]'
                      }`}
                    >
                      {s.grade.replace('Grade ', 'G')}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3-Tab Segmented Switcher (Eliminates Endless Vertical Scroll) */}
        <div
          role="tablist"
          aria-label="Mentor dashboard sections"
          className="grid grid-cols-3 gap-1 rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-1 shadow-2xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === 'requests'}
            onClick={() => setMobileTab('requests')}
            className={`inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl px-2 py-2 text-xs font-bold transition ${
              mobileTab === 'requests'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'text-[var(--cb-text-muted)] hover:text-[var(--cb-text)]'
            }`}
          >
            <Inbox className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Requests</span>
            {pendingRequests.length > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                  mobileTab === 'requests'
                    ? 'bg-white/20 text-white'
                    : 'bg-amber-500/20 text-amber-800 dark:text-amber-200'
                }`}
              >
                {pendingRequests.length}
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === 'students'}
            onClick={() => setMobileTab('students')}
            className={`inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl px-2 py-2 text-xs font-bold transition ${
              mobileTab === 'students'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'text-[var(--cb-text-muted)] hover:text-[var(--cb-text)]'
            }`}
          >
            <Users className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Students</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === 'stages'}
            onClick={() => setMobileTab('stages')}
            className={`inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl px-2 py-2 text-xs font-bold transition ${
              mobileTab === 'stages'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'text-[var(--cb-text-muted)] hover:text-[var(--cb-text)]'
            }`}
          >
            <Layers className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">5 Stages</span>
          </button>
        </div>

        {/* Active Mobile Tab Panel */}
        {mobileTab === 'requests' && (
          <section className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-3.5 shadow-2xs">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold text-[var(--cb-text)]">
                Human Mentor Requests
              </h2>
              <button
                type="button"
                onClick={() => setActiveSection('inbox')}
                className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-300"
              >
                Full inbox →
              </button>
            </div>
            {renderRequestCards(true)}
          </section>
        )}

        {mobileTab === 'students' && (
          <section className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-3.5 shadow-2xs">
            <div className="mb-3">
              <h2 className="font-display text-sm font-bold text-[var(--cb-text)]">
                Student Caseload ({caseload.length})
              </h2>
              <p className="text-[11px] text-[var(--cb-text-muted)]">
                Tap any student to load their record across all 5 stages.
              </p>
            </div>
            {renderCaseloadCards(true)}
          </section>
        )}

        {mobileTab === 'stages' && (
          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 px-0.5">
              <div className="min-w-0">
                <h2 className="truncate font-display text-sm font-bold text-[var(--cb-text)]">
                  {ecr.learner.name} · {ecr.learner.grade}
                </h2>
                <p className="truncate text-[11px] text-[var(--cb-text-muted)]">
                  {ecr.learner.school} · Mood:{' '}
                  {ecr.discovery.emotionalMapping.selectedMood || 'Not logged'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSection('discovery')}
                className="shrink-0 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-300"
              >
                Notes →
              </button>
            </div>

            <div className="space-y-2.5">
              {stageCards.map((card) => {
                const Icon = card.icon;
                return (
                  <button
                    key={`mobile-${card.id}`}
                    type="button"
                    onClick={() => setActiveSection(card.id)}
                    className="flex w-full items-center gap-3 rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-3.5 text-left shadow-2xs transition hover:border-teal-400"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-500/12 text-teal-700 dark:text-teal-300">
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                          {card.step}
                        </span>
                        <StatusBadge status={card.status} />
                      </div>
                      <p className="mt-0.5 truncate font-display text-sm font-bold text-[var(--cb-text)]">
                        {card.title}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] font-medium text-[var(--cb-text-muted)]">
                        {card.highlight}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-[var(--cb-text-muted)]" />
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {/* ====================================================================
          DESKTOP WEB WORKSPACE (>= 1024px, non-mobile-app mode)
         ==================================================================== */}
      <div className={`${desktopLayoutClass} space-y-6`}>
        {/* Main Split: Incoming Human-Mentor Requests (Left) + Caseload Roster (Right) */}
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="min-w-0 rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-5 shadow-2xs lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cb-border)] pb-4">
              <div>
                <h2 className="font-display text-base font-bold text-[var(--cb-text)] sm:text-lg">
                  Students Requesting a Human Mentor
                </h2>
                <p className="mt-0.5 text-xs text-[var(--cb-text-muted)]">
                  Learners who chose to talk with a real Career Doctor rather than Dr Who&apos;s-Who AI.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSection('inbox')}
                className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-300"
              >
                View full inbox →
              </button>
            </div>
            {renderRequestCards(false)}
          </section>

          <section className="min-w-0 rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-5 shadow-2xs lg:col-span-5">
            <div className="border-b border-[var(--cb-border)] pb-4">
              <h2 className="font-display text-base font-bold text-[var(--cb-text)] sm:text-lg">
                Student Caseload
              </h2>
              <p className="mt-0.5 text-xs text-[var(--cb-text-muted)]">
                Select a student to load their complete Electronic Career Record across all 5 stages.
              </p>
            </div>
            {renderCaseloadCards(false)}
          </section>
        </div>

        {/* Active Student 5-Stage ECR Quick Access */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[var(--cb-text)] sm:text-lg">
                Active Student Record: {ecr.learner.name} ({ecr.learner.grade})
              </h2>
              <p className="text-xs text-[var(--cb-text-muted)]">
                {ecr.learner.school} · {ecr.learner.ecrCode} · Mood:{' '}
                {ecr.discovery.emotionalMapping.selectedMood || 'Not logged yet'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('discovery')}
              className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-300"
            >
              Open Intake &amp; Private Notes →
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {stageCards.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setActiveSection(card.id)}
                  className="flex flex-col justify-between rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-5 text-left shadow-2xs transition hover:border-teal-400"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                        <Icon className="h-4 w-4" />
                        {card.step}
                      </span>
                      <StatusBadge status={card.status} />
                    </div>
                    <h3 className="mt-3 font-display text-base font-bold text-[var(--cb-text)]">
                      {card.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--cb-text-muted)]">
                      {card.detail}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--cb-border)] pt-3 text-xs font-semibold text-teal-700 dark:text-teal-300">
                    <span className="truncate">{card.highlight}</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
