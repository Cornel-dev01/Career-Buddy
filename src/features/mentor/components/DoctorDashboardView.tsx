import React from 'react';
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
  Lock,
  MessageSquare,
  Stethoscope,
  Users,
} from 'lucide-react';
import { computeEcrMetrics, useMockStore } from '../../../shared/store/mockStore';
import { ECRStageId, MentorHandoffStatus } from '../../../shared/types/ecr';
import { StatusBadge } from '../../../shared/components/StatusBadge';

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
    label: 'Session Scheduled',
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
      highlight: `Confidence ${ecr.discovery.emotionalMapping.confidenceLevel}/10 · Anxiety ${ecr.discovery.emotionalMapping.anxietyLevel}/10`,
      detail: 'Review interests, emotional baseline, AI handoffs, and private clinical notes.',
      icon: HeartPulse,
    },
    {
      id: 'diagnosis',
      step: 'Stage 2',
      title: 'Career Prescriptions',
      status: ecr.diagnosis.status,
      highlight: `${ecr.diagnosis.reports.length} paths · ${metrics.completedMicroTasks}/${metrics.totalMicroTasks} tasks done`,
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
      highlight: `${ecr.graduation.portfolioItems.length} builds · ${ecr.graduation.careerToolkit.bursaryMatches.length} opportunities`,
      detail: 'Review emotional trends, reflections, student portfolio, and printable Career CV.',
      icon: Award,
    },
  ];

  const handleOpenRequest = (studentId: string) => {
    selectCaseloadStudent(studentId);
    setActiveSection('inbox');
  };

  return (
    <div className="space-y-6">
      {/* Calm Mentor Welcome Banner */}
      <section className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-5 shadow-2xs sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-300/60 bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800 dark:border-teal-500/35 dark:bg-teal-500/15 dark:text-teal-200">
                <Stethoscope className="h-3.5 w-3.5" />
                Career Doctor Portal
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-2.5 py-1 text-xs font-medium text-[var(--cb-text-muted)]">
                <Lock className="h-3 w-3 text-teal-600 dark:text-teal-400" />
                Human Mentorship Mode
              </span>
            </div>
            <h1 className="font-display text-xl font-bold tracking-tight text-[var(--cb-text)] sm:text-2xl lg:text-3xl">
              Welcome, {mentorProfile?.name || 'Career Mentor'}
            </h1>
            <p className="max-w-2xl text-sm text-[var(--cb-text-muted)]">
              Review students who requested to speak with a real mentor beyond Dr Who&apos;s-Who AI, reply directly, schedule 1-on-1 check-ins, and keep private clinical notes isolated from learner views.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setActiveSection('inbox')}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-800 sm:w-auto"
            >
              <Inbox className="h-4 w-4" />
              <span>
                Open Mentor Inbox
                {pendingRequests.length > 0 ? ` (${pendingRequests.length})` : ''}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 4 Responsive KPI Summary Cards */}
      <section
        aria-label="Caseload summary metrics"
        className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
      >
        <div className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-4 shadow-2xs">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--cb-text-muted)]">
            <span>Active Caseload</span>
            <Users className="h-4 w-4 text-teal-600 dark:text-teal-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-[var(--cb-text)]">
            {caseload.length}
          </p>
          <p className="mt-0.5 text-xs text-[var(--cb-text-muted)]">
            Students assigned to you
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveSection('inbox')}
          className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-4 text-left shadow-2xs transition hover:border-teal-400"
        >
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--cb-text-muted)]">
            <span>Open Requests</span>
            <MessageSquare className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-[var(--cb-text)]">
            {pendingRequests.length}
          </p>
          <p className="mt-0.5 text-xs text-teal-700 dark:text-teal-300">
            AI → Human handoffs →
          </p>
        </button>

        <div className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-4 shadow-2xs">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--cb-text-muted)]">
            <span>Booked Sessions</span>
            <CalendarClock className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-[var(--cb-text)]">
            {scheduledCount}
          </p>
          <p className="mt-0.5 text-xs text-[var(--cb-text-muted)]">
            Confirmed 1-on-1 check-ins
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-4 shadow-2xs">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--cb-text-muted)]">
            <span>Watch Flags</span>
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-[var(--cb-text)]">
            {watchNotesCount}
          </p>
          <p className="mt-0.5 text-xs text-[var(--cb-text-muted)]">
            Private notes needing care
          </p>
        </div>
      </section>

      {/* Main Split: Incoming Human-Mentor Requests (Left) + Caseload Roster (Right) */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Incoming AI -> Human Requests */}
        <section className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-5 shadow-2xs lg:col-span-7">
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

          <div className="mt-4 space-y-3">
            {requests.map((req) => {
              const badge = REQUEST_STATUS_META[req.status];
              return (
                <div
                  key={req.id}
                  className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-700 font-display text-xs font-bold text-white">
                        {req.avatarInitials}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-bold text-[var(--cb-text)]">
                          {req.studentName}{' '}
                          <span className="font-sans text-xs font-medium text-[var(--cb-text-muted)]">
                            · {req.grade}
                          </span>
                        </p>
                        <p className="truncate text-xs text-[var(--cb-text-muted)]">
                          {req.school} · {req.requestedAt}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {req.priority === 'attention' && req.status !== 'resolved' && (
                        <span className="rounded-full border border-rose-300/70 bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-800 dark:border-rose-400/35 dark:bg-rose-500/15 dark:text-rose-200">
                          Priority
                        </span>
                      )}
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.classes}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                  </div>

                  <p className="mt-3 text-sm font-semibold text-[var(--cb-text)]">
                    {req.topic}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--cb-text-muted)]">
                    {req.reasonForHumanMentor}
                  </p>

                  <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--cb-border)] pt-3">
                    <span className="text-[11px] font-medium text-[var(--cb-text-muted)]">
                      Preferred: <strong className="text-[var(--cb-text)]">{req.preferredMode}</strong>
                      {req.scheduledSession
                        ? ` · ${req.scheduledSession.date} (${req.scheduledSession.time})`
                        : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleOpenRequest(req.studentId)}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-teal-800"
                    >
                      <span>Respond / Open</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Caseload Switcher */}
        <section className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-5 shadow-2xs lg:col-span-5">
          <div className="border-b border-[var(--cb-border)] pb-4">
            <h2 className="font-display text-base font-bold text-[var(--cb-text)] sm:text-lg">
              Student Caseload
            </h2>
            <p className="mt-0.5 text-xs text-[var(--cb-text-muted)]">
              Select a student to load their complete Electronic Career Record across all 5 stages.
            </p>
          </div>

          <div className="mt-4 space-y-2.5">
            {caseload.map((entry) => {
              const s = entry.ecr.learner;
              const em = entry.ecr.discovery.emotionalMapping;
              const m = computeEcrMetrics(entry.ecr);
              const isSelected = s.id === ecr.learner.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => selectCaseloadStudent(entry.id)}
                  aria-pressed={isSelected}
                  className={`flex w-full flex-col gap-2 rounded-2xl border p-3.5 text-left transition ${
                    isSelected
                      ? 'border-teal-500 bg-teal-50/70 ring-1 ring-teal-500/30 dark:border-teal-400 dark:bg-teal-500/15'
                      : 'border-[var(--cb-border)] bg-[var(--cb-surface-alt)] hover:border-teal-400/60'
                  }`}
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
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-teal-700 px-2.5 py-0.5 text-[10px] font-bold text-white">
                        <CheckCircle2 className="h-3 w-3" /> Active
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="rounded-lg bg-[var(--cb-surface)] px-2 py-0.5 font-semibold text-emerald-700 dark:text-emerald-300">
                      Confidence {em.confidenceLevel}/10
                    </span>
                    <span className="rounded-lg bg-[var(--cb-surface)] px-2 py-0.5 font-semibold text-amber-700 dark:text-amber-300">
                      Anxiety {em.anxietyLevel}/10
                    </span>
                    <span className="rounded-lg bg-[var(--cb-surface)] px-2 py-0.5 font-medium text-[var(--cb-text-muted)]">
                      Plan {m.curriculumPercent}%
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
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
              {ecr.learner.school} · {ecr.learner.ecrCode} · Mood: {ecr.discovery.emotionalMapping.selectedMood || 'Not logged yet'}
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
  );
};
