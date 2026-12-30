import React, { useState } from 'react';
import {
  Award,
  BookOpenCheck,
  CheckCircle2,
  FileText,
  FolderKanban,
  GraduationCap,
  MessageSquareQuote,
  Stethoscope,
  TrendingUp,
} from 'lucide-react';
import { computeEcrMetrics, useMockStore } from '../../../shared/store/mockStore';
import { StatusBadge } from '../../../shared/components/StatusBadge';
import { CareerToolkitGenerator } from '../../toolkit/components/CareerToolkitGenerator';

type OutcomesTab = 'summary' | 'portfolio' | 'cv' | 'opportunities';

export const DoctorOutcomesView: React.FC = () => {
  const { ecr } = useMockStore();
  const { graduation, checkins, curriculum, diagnosis, learner } = ecr;
  const metrics = computeEcrMetrics(ecr);
  const [activeTab, setActiveTab] = useState<OutcomesTab>('summary');

  const points = checkins.trendHistory;
  const firstPt = points[0];
  const lastPt = points[points.length - 1];

  const loggedReflections: {
    id: string;
    source: string;
    date: string;
    title: string;
    text: string;
  }[] = [
    ...diagnosis.reports.flatMap((rep) =>
      rep.assignedExplorationMicroTasks
        .filter((t) => t.learnerReflection)
        .map((t) => ({
          id: `ref-${t.id}`,
          source: `Stage 2 · ${rep.title}`,
          date: t.completedAt ?? 'Completed',
          title: t.title,
          text: t.learnerReflection!,
        }))
    ),
    ...curriculum.growthPlanModules
      .filter((m) => m.submittedReflection)
      .map((m) => ({
        id: `ref-${m.id}`,
        source: `Stage 3 · Month ${m.monthNumber}`,
        date: m.dueLabel,
        title: m.title,
        text: m.submittedReflection!,
      })),
    ...checkins.consultations.map((c) => ({
      id: `ref-${c.id}`,
      source: `Stage 4 · ${c.monthLabel}`,
      date: c.date,
      title: c.sessionTitle,
      text: c.learnerReflection,
    })),
  ];

  // Clean responsive SVG chart geometry
  const width = 640;
  const height = 220;
  const padX = 42;
  const padY = 24;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;
  const getX = (idx: number) =>
    points.length <= 1 ? padX + plotW / 2 : padX + (idx / (points.length - 1)) * plotW;
  const getY = (val: number) => padY + ((10 - val) / 9) * plotH;

  const confidencePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(p.confidence).toFixed(1)}`)
    .join(' ');
  const anxietyPath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(p.anxiety).toFixed(1)}`)
    .join(' ');

  const tabs: {
    id: OutcomesTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'summary', label: 'Trends & Progress', icon: TrendingUp },
    { id: 'portfolio', label: 'Portfolio & Reflections', icon: FolderKanban },
    { id: 'cv', label: 'Career CV', icon: FileText },
    { id: 'opportunities', label: 'Opportunities', icon: GraduationCap },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <section className="no-print rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-4 shadow-2xs sm:p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-300/60 bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800 dark:border-teal-500/35 dark:bg-teal-500/15 dark:text-teal-200">
                <Stethoscope className="h-3.5 w-3.5" />
                Stage 5 · Mentor Outcomes Review
              </span>
              <StatusBadge status={graduation.status} />
            </div>
            <h1 className="mt-2 font-display text-xl font-bold text-[var(--cb-text)] sm:text-2xl">
              {learner.name}&apos;s Outcomes, Portfolio &amp; Career Toolkit
            </h1>
            <p className="mt-1 text-xs text-[var(--cb-text-muted)] sm:text-sm">
              Review longitudinal confidence/anxiety trends, verified student builds, printable CV, and matched bursaries.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-1.5 sm:min-w-[280px] sm:gap-2">
            <div className="rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-2 py-2 text-center sm:px-3">
              <p className="text-[10px] font-semibold uppercase text-[var(--cb-text-muted)]">Plan</p>
              <p className="font-display text-sm font-bold text-teal-700 sm:text-base dark:text-teal-300">
                {metrics.curriculumPercent}%
              </p>
            </div>
            <div className="rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-2 py-2 text-center sm:px-3">
              <p className="text-[10px] font-semibold uppercase text-[var(--cb-text-muted)]">Builds</p>
              <p className="font-display text-sm font-bold text-[var(--cb-text)] sm:text-base">
                {graduation.portfolioItems.length}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-2 py-2 text-center sm:px-3">
              <p className="text-[10px] font-semibold uppercase text-[var(--cb-text-muted)]">Badges</p>
              <p className="font-display text-sm font-bold text-[var(--cb-text)] sm:text-base">
                {metrics.unlockedBadges}/{metrics.totalBadges}
              </p>
            </div>
          </div>
        </div>

        {/* Static Theme-Synced Tab Switcher */}
        <nav
          aria-label="Outcomes Review Sections"
          className="mt-4 grid grid-cols-2 gap-1.5 border-t border-[var(--cb-border)] pt-3.5 sm:flex sm:flex-wrap sm:items-center sm:gap-2"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex min-h-[40px] min-w-0 items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-[11px] font-bold transition sm:justify-start sm:gap-2 sm:px-4 sm:text-xs ${
                  active
                    ? 'bg-teal-700 text-white shadow-2xs'
                    : 'border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-[var(--cb-text-muted)] hover:border-teal-400 hover:text-[var(--cb-text)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </section>

      {/* TAB 1: Trends & Progress */}
      {activeTab === 'summary' && (
        <div className="grid gap-5 lg:grid-cols-12">
          <section className="min-w-0 rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-4 shadow-2xs sm:p-5 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-[var(--cb-text)]">
                  Confidence vs. Career Anxiety Trajectory
                </h2>
                <p className="text-xs text-[var(--cb-text-muted)]">
                  Tracked across Discovery baseline and monthly pulse check-ins (scale 1–10).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  Confidence
                </span>
                <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-300">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                  Anxiety
                </span>
              </div>
            </div>

            {points.length > 0 ? (
              <div className="mt-4 overflow-x-auto">
                <svg
                  viewBox={`0 0 ${width} ${height}`}
                  className="h-auto w-full min-w-[320px]"
                  role="img"
                  aria-label="Line chart of student confidence and anxiety over time"
                >
                  {[2, 4, 6, 8, 10].map((v) => {
                    const y = getY(v);
                    return (
                      <g key={v}>
                        <line
                          x1={padX}
                          y1={y}
                          x2={width - padX}
                          y2={y}
                          stroke="var(--cb-border)"
                          strokeDasharray="4 4"
                        />
                        <text
                          x={padX - 10}
                          y={y + 4}
                          textAnchor="end"
                          fill="var(--cb-text-muted)"
                          fontSize="11"
                        >
                          {v}
                        </text>
                      </g>
                    );
                  })}
                  <path
                    d={confidencePath}
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d={anxietyPath}
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {points.map((pt, i) => {
                    const x = getX(i);
                    return (
                      <g key={pt.month}>
                        <circle cx={x} cy={getY(pt.confidence)} r="4.5" fill="#10b981" />
                        <circle cx={x} cy={getY(pt.anxiety)} r="4.5" fill="#f59e0b" />
                        <text
                          x={x}
                          y={height - 6}
                          textAnchor="middle"
                          fill="var(--cb-text-muted)"
                          fontSize="11"
                        >
                          {pt.month}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            ) : (
              <p className="mt-4 text-xs text-[var(--cb-text-muted)]">
                No check-in trend history recorded yet.
              </p>
            )}

            {firstPt && lastPt && (
              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[var(--cb-border)] pt-4 text-xs">
                <div className="rounded-xl bg-[var(--cb-surface-alt)] p-3">
                  <p className="text-[var(--cb-text-muted)]">Confidence Change</p>
                  <p className="mt-0.5 font-display text-base font-bold text-emerald-700 dark:text-emerald-300">
                    {firstPt.confidence}/10 → {lastPt.confidence}/10
                  </p>
                </div>
                <div className="rounded-xl bg-[var(--cb-surface-alt)] p-3">
                  <p className="text-[var(--cb-text-muted)]">Anxiety Change</p>
                  <p className="mt-0.5 font-display text-base font-bold text-amber-700 dark:text-amber-300">
                    {firstPt.anxiety}/10 → {lastPt.anxiety}/10
                  </p>
                </div>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-5 shadow-2xs lg:col-span-4">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-[var(--cb-text)]">
              <Award className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              Completed Milestones
            </h2>
            <p className="mt-0.5 text-xs text-[var(--cb-text-muted)]">
              Verified accomplishments earned by {learner.preferredName}.
            </p>
            <div className="mt-4 space-y-2.5">
              {graduation.achievements.map((ach) => (
                <div
                  key={ach.id}
                  className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs ${
                    ach.unlocked
                      ? 'border-teal-300/60 bg-teal-50/50 dark:border-teal-500/35 dark:bg-teal-500/10'
                      : 'border-[var(--cb-border)] bg-[var(--cb-surface-alt)] opacity-70'
                  }`}
                >
                  <CheckCircle2
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      ach.unlocked
                        ? 'text-teal-700 dark:text-teal-300'
                        : 'text-[var(--cb-text-muted)]'
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="font-bold text-[var(--cb-text)]">{ach.title}</p>
                    <p className="mt-0.5 text-[11px] text-[var(--cb-text-muted)]">
                      {ach.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: Portfolio & Reflections */}
      {activeTab === 'portfolio' && (
        <div className="grid gap-5 lg:grid-cols-12">
          <section className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-5 shadow-2xs lg:col-span-6">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-[var(--cb-text)]">
              <BookOpenCheck className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              Student Portfolio Builds ({graduation.portfolioItems.length})
            </h2>
            <div className="mt-4 space-y-3">
              {graduation.portfolioItems.length === 0 ? (
                <p className="text-xs text-[var(--cb-text-muted)]">
                  No portfolio builds uploaded yet.
                </p>
              ) : (
                graduation.portfolioItems.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-4 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold text-teal-800 dark:bg-teal-500/15 dark:text-teal-200">
                        {item.artifactType}
                      </span>
                      <span className="text-[11px] text-[var(--cb-text-muted)]">
                        {item.careerPath}
                      </span>
                    </div>
                    <h3 className="mt-2 font-display text-sm font-bold text-[var(--cb-text)]">
                      {item.title}
                    </h3>
                    <p className="mt-1 leading-relaxed text-[var(--cb-text-muted)]">
                      {item.summary}
                    </p>
                    {item.skillsDemonstrated.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {item.skillsDemonstrated.map((skill) => (
                          <span
                            key={skill}
                            className="rounded-md border border-[var(--cb-border)] bg-[var(--cb-surface)] px-2 py-0.5 text-[10px] font-medium text-[var(--cb-text)]"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    )}
                  </article>
                ))
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-5 shadow-2xs lg:col-span-6">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-[var(--cb-text)]">
              <MessageSquareQuote className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              Student Reflections Log ({loggedReflections.length})
            </h2>
            <div className="mt-4 space-y-3">
              {loggedReflections.length === 0 ? (
                <p className="text-xs text-[var(--cb-text-muted)]">
                  No written reflections logged yet.
                </p>
              ) : (
                loggedReflections.map((ref) => (
                  <article
                    key={ref.id}
                    className="rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-4 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--cb-text-muted)]">
                      <span className="font-semibold text-teal-700 dark:text-teal-300">
                        {ref.source}
                      </span>
                      <span>{ref.date}</span>
                    </div>
                    <p className="mt-1 font-bold text-[var(--cb-text)]">{ref.title}</p>
                    <p className="mt-1.5 italic leading-relaxed text-[var(--cb-text-muted)]">
                      &ldquo;{ref.text}&rdquo;
                    </p>
                  </article>
                ))
              )}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3 & 4: Career CV & Opportunities */}
      {(activeTab === 'cv' || activeTab === 'opportunities') && (
        <CareerToolkitGenerator controlledTab={activeTab} />
      )}
    </div>
  );
};
