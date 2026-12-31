import React, { Suspense, useState } from 'react';
import {
  Award,
  BookOpenCheck,
  Coins,
  Compass,
  FolderKanban,
  HeartHandshake,
  Lock,
  MessageSquareQuote,
  Microscope,
  Palette,
  Pin,
  Plus,
  Rocket,
  Sparkles,
  Star,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  COMPANION_COSMETICS,
  computeEcrMetrics,
  getLevelProgress,
  useMockStore,
} from '../../../shared/store/mockStore';
import { AchievementBadge } from '../../../shared/types/ecr';
import { StatusBadge } from '../../../shared/components/StatusBadge';
import { PointRewardPill } from '../../../shared/components/PointRewardPill';

const TrophyVault3D = React.lazy(() =>
  import('../../../shared/components/three/TrophyVault3D').then((m) => ({
    default: m.TrophyVault3D,
  }))
);

const BADGE_ICONS: Record<
  AchievementBadge['iconName'],
  React.ComponentType<{ className?: string }>
> = {
  Compass,
  HeartHandshake,
  Sparkles,
  Microscope,
  Award,
  Rocket,
};

interface YearEndSummaryDashboardProps {
  section?: 'vault' | 'builds';
}

export const YearEndSummaryDashboard: React.FC<YearEndSummaryDashboardProps> = ({
  section = 'vault',
}) => {
  const {
    ecr,
    rewards,
    role,
    setFeaturedAchievement,
    equipCosmetic,
    addPortfolioItem,
    deletePortfolioItem,
    setActiveSection,
  } = useMockStore();
  const { graduation, checkins, curriculum, diagnosis, learner } = ecr;
  const metrics = computeEcrMetrics(ecr);
  const levelInfo = getLevelProgress(rewards.totalPoints);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  // Add Real-World Build form state
  const [buildTitle, setBuildTitle] = useState('');
  const [buildCareer, setBuildCareer] = useState('');
  const [buildType, setBuildType] = useState('Personal Project');
  const [buildSummary, setBuildSummary] = useState('');
  const [buildSkills, setBuildSkills] = useState('');

  const points = checkins.trendHistory;
  const firstPt = points[0];
  const lastPt = points[points.length - 1];

  const featuredAchievement =
    graduation.achievements.find(
      (a) => a.id === graduation.featuredAchievementId && a.unlocked
    ) ?? graduation.achievements.find((a) => a.unlocked);

  const unlockedCosmetics = rewards.unlockedCosmetics ?? ['default'];
  const equippedCosmetic = rewards.equippedCosmetic ?? 'default';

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

  const handleAddBuild = (e: React.FormEvent) => {
    e.preventDefault();
    if (!buildTitle.trim() || !buildSummary.trim()) return;
    addPortfolioItem({
      title: buildTitle,
      careerPath: buildCareer || 'Personal Exploration',
      artifactType: buildType,
      summary: buildSummary,
      skillsDemonstrated: buildSkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });
    setBuildTitle('');
    setBuildCareer('');
    setBuildSummary('');
    setBuildSkills('');
  };

  // SVG Chart dimensions
  const width = 640;
  const height = 220;
  const padX = 42;
  const padY = 24;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const getX = (idx: number) =>
    points.length <= 1
      ? padX + plotW / 2
      : padX + (idx / (points.length - 1)) * plotW;

  const getY = (val: number) => padY + ((10 - val) / 9) * plotH;

  const confidencePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(p.confidence)}`)
    .join(' ');

  const anxietyPath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(p.anxiety)}`)
    .join(' ');

  const confidenceArea =
    points.length > 0
      ? `${confidencePath} L ${getX(points.length - 1)} ${padY + plotH} L ${getX(
          0
        )} ${padY + plotH} Z`
      : '';

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : lastPt;

  if (section === 'builds') {
    return (
      <div className="space-y-6">
        {/* Player-Authored Real-World Builds */}
        <section className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-4 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 font-game text-xs font-bold uppercase tracking-wider text-teal-800 dark:bg-teal-500/15 dark:text-teal-200">
                <FolderKanban className="h-3.5 w-3.5" />
                Your Story &amp; Real-World Builds
              </span>
              <h2 className="mt-2 font-display text-xl font-bold text-[var(--cb-text)]">
                Showcase What You&apos;ve Built or Created
              </h2>
              <p className="mt-1 text-xs text-[var(--cb-text-muted)]">
                Add any real project — coding, art, music, sports, crafts, videos, or volunteer work. It syncs straight onto your Career CV!
              </p>
            </div>
            <PointRewardPill
              points={12}
              earned={rewards.rewardedTaskIds.includes('portfolio:first-build')}
            />
          </div>

          <form
            onSubmit={handleAddBuild}
            className="mt-5 grid gap-3 rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-4 sm:grid-cols-2"
          >
            <div>
              <label className="block text-xs font-semibold text-[var(--cb-text)]">
                Project / Build Title *
              </label>
              <input
                type="text"
                required
                value={buildTitle}
                onChange={(e) => setBuildTitle(e.target.value)}
                placeholder="e.g., Mini Weather Station or Comic Zine"
                className="mt-1 w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] px-3 py-2 text-xs text-[var(--cb-text)] outline-none focus:border-teal-500"
              />
            </div>
            <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[var(--cb-text)]">
                  Interest / Path
                </label>
                <input
                  type="text"
                  value={buildCareer}
                  onChange={(e) => setBuildCareer(e.target.value)}
                  placeholder="e.g., Game Design"
                  className="mt-1 w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] px-3 py-2 text-xs text-[var(--cb-text)] outline-none focus:border-teal-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--cb-text)]">
                  Type
                </label>
                <select
                  value={buildType}
                  onChange={(e) => setBuildType(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] px-2.5 py-2 text-xs text-[var(--cb-text)] outline-none focus:border-teal-500"
                >
                  <option>Personal Project</option>
                  <option>Prototype</option>
                  <option>Artwork / Story</option>
                  <option>School Showcase</option>
                  <option>Community Impact</option>
                </select>
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[var(--cb-text)]">
                What did you make &amp; learn? *
              </label>
              <textarea
                rows={2}
                required
                value={buildSummary}
                onChange={(e) => setBuildSummary(e.target.value)}
                placeholder="Tell your story in your own words..."
                className="mt-1 w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-2.5 text-xs text-[var(--cb-text)] outline-none focus:border-teal-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--cb-text)]">
                Skills Used (comma separated)
              </label>
              <input
                type="text"
                value={buildSkills}
                onChange={(e) => setBuildSkills(e.target.value)}
                placeholder="e.g., Sketching, Teamwork, Problem Solving"
                className="mt-1 w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] px-3 py-2 text-xs text-[var(--cb-text)] outline-none focus:border-teal-500"
              />
            </div>
            <div className="flex items-end justify-end">
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-teal-700 sm:w-auto"
              >
                <Plus className="h-4 w-4" />
                <span>Add Build to Trophy Case</span>
              </button>
            </div>
          </form>

          {graduation.portfolioItems.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-[var(--cb-border)] p-8 text-center text-xs text-[var(--cb-text-muted)]">
              No showcase builds yet — add your very first project above to light up your Career CV!
            </div>
          ) : (
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {graduation.portfolioItems.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-4 text-xs"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-teal-800 dark:bg-teal-500/20 dark:text-teal-200">
                          {item.careerPath} · {item.artifactType}
                        </span>
                        <h3 className="mt-1.5 font-display text-sm font-bold text-[var(--cb-text)]">
                          {item.title}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => deletePortfolioItem(item.id)}
                        aria-label={`Remove ${item.title}`}
                        className="rounded-lg p-1 text-slate-400 transition hover:text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="mt-1.5 leading-relaxed text-[var(--cb-text-muted)]">
                      {item.summary}
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-1">
                      {item.skillsDemonstrated.map((sk) => (
                        <span
                          key={sk}
                          className="rounded-md border border-[var(--cb-border)] bg-[var(--cb-surface)] px-2 py-0.5 text-[10px] font-semibold text-[var(--cb-text)]"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>
                  <p className="mt-3 border-t border-[var(--cb-border)] pt-2 text-[11px] italic text-teal-700 dark:text-teal-300">
                    {item.mentorFeedback}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Logged Reflections Archive */}
        <section className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-4 shadow-xs sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[var(--cb-text)]">
              Logged Reflections Archive
            </h2>
            <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800 dark:bg-teal-500/20 dark:text-teal-200">
              {loggedReflections.length} entries
            </span>
          </div>

          {loggedReflections.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-[var(--cb-border)] p-5 text-center text-xs text-[var(--cb-text-muted)]">
              Complete exploration quests or learning modules to see your personal reflections collected here.
            </p>
          ) : (
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {loggedReflections.map((ref) => (
                <div
                  key={ref.id}
                  className="rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-3.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wide text-teal-700 dark:text-teal-300">
                    <span>{ref.source}</span>
                    <span className="text-[var(--cb-text-muted)]">{ref.date}</span>
                  </div>
                  <p className="mt-1 font-semibold text-[var(--cb-text)]">{ref.title}</p>
                  <p className="mt-1 italic leading-relaxed text-[var(--cb-text-muted)]">
                    &ldquo;{ref.text}&rdquo;
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* 3D Achievement Trophy Vault */}
      <div className="no-print">
        <Suspense
          fallback={
            <div className="flex h-48 items-center justify-center rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] font-game text-xs text-teal-600 dark:text-teal-300">
              Loading 3D Trophy Vault...
            </div>
          }
        >
          <TrophyVault3D
            achievements={graduation.achievements}
            reducedMotion={rewards.reducedMotion3D}
          />
        </Suspense>
      </div>

      {/* Celebratory RPG Hero Banner */}
      <section className="no-print overflow-hidden rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] shadow-xs">
        <div
          className="p-4 text-white sm:p-6"
          style={{
            background:
              'linear-gradient(115deg, var(--cb-primary-hover) 0%, var(--cb-primary) 58%, color-mix(in srgb, var(--cb-accent) 72%, var(--cb-primary-hover)) 100%)',
          }}
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 font-game text-xs font-bold uppercase tracking-wider text-white backdrop-blur-xs">
                  <Award className="h-3.5 w-3.5" />
                  Zone 5 · Hall of Vanguards
                </span>
                <StatusBadge status={graduation.status} />
                {role === 'doctor' && (
                  <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold text-white">
                    Doctor Review Mode
                  </span>
                )}
              </div>
              <h1 className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl">
                {learner.preferredName}&apos;s Trophy Case &amp; Hero Story
              </h1>
              <p className="mt-1 max-w-2xl text-sm text-white/90">
                {learner.heroMotto ||
                  `Lv ${levelInfo.level} ${levelInfo.title} · Celebrating your own choices, real builds, and growing confidence.`}
              </p>

              {/* Compact RPG Snapshot Pills */}
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-bold">
                <span className="rounded-full bg-white/15 px-2.5 py-1 text-white">
                  Lv {levelInfo.level} · {levelInfo.title}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/25 px-2.5 py-1 text-amber-100">
                  <Coins className="h-3.5 w-3.5" />
                  {rewards.careerCoins ?? 0} Coins
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-white">
                  <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
                  {rewards.starsEarned} Stars
                </span>
                {featuredAchievement && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/25 px-2.5 py-1 text-emerald-100">
                    <Pin className="h-3 w-3" />
                    Showcase: {featuredAchievement.title}
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-2xl bg-white/15 px-4 py-3 text-right text-white backdrop-blur-xs">
              <p className="text-[11px] font-bold uppercase tracking-wider text-white/85">
                Quest Readiness
              </p>
              <p className="font-display text-3xl font-bold text-white">
                {Math.min(100, Math.max(graduation.readinessScore, metrics.curriculumPercent))}%
              </p>
              <p className="text-[11px] text-white/85">
                {rewards.totalPoints} total XP
              </p>
            </div>
          </div>
        </div>

        {/* 4 Celebratory KPI Cards */}
        <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4">
          <div className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--cb-text-muted)]">
              <BookOpenCheck className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              Modules Completed
            </p>
            <p className="mt-1 font-display text-2xl font-bold text-[var(--cb-text)]">
              {metrics.completedModules}/{metrics.totalModules}
            </p>
            <p className="text-xs font-medium text-teal-700 dark:text-teal-300">
              {metrics.curriculumPercent}% of 12-mo plan
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--cb-text-muted)]">
              <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Confidence Growth
            </p>
            <p className="mt-1 font-display text-2xl font-bold text-emerald-700 dark:text-emerald-300">
              {firstPt && lastPt ? (
                <>
                  {firstPt.confidence} → {lastPt.confidence}
                  <span className="text-sm font-medium text-[var(--cb-text-muted)]">/10</span>
                </>
              ) : (
                <>
                  {ecr.discovery.emotionalMapping.confidenceLevel}
                  <span className="text-sm font-medium text-[var(--cb-text-muted)]">/10</span>
                </>
              )}
            </p>
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
              {firstPt && lastPt
                ? `Anxiety ${firstPt.anxiety} → ${lastPt.anxiety}/10`
                : `Current anxiety ${ecr.discovery.emotionalMapping.anxietyLevel}/10`}
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--cb-text-muted)]">
              <FolderKanban className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
              Showcase Builds
            </p>
            <p className="mt-1 font-display text-2xl font-bold text-[var(--cb-text)]">
              {graduation.portfolioItems.length}
            </p>
            <p className="text-xs font-medium text-cyan-700 dark:text-cyan-300">
              Synced to your CV
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--cb-text-muted)]">
              <MessageSquareQuote className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              Reflections &amp; Badges
            </p>
            <p className="mt-1 font-display text-2xl font-bold text-[var(--cb-text)]">
              {loggedReflections.length}
            </p>
            <p className="text-xs text-[var(--cb-text-muted)]">
              {metrics.unlockedBadges}/{metrics.totalBadges} trophies unlocked
            </p>
          </div>
        </div>
      </section>

      {/* Quick-Equip 3D Owl Loadout Strip */}
      <section className="no-print rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-4 shadow-xs sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-teal-600 dark:text-teal-300" />
            <h2 className="font-display text-base font-bold text-[var(--cb-text)]">
              Quick-Equip Owl Gear
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setActiveSection('character')}
            className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-300"
          >
            Visit Buddy Shop →
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {COMPANION_COSMETICS.map((item) => {
            const owned = unlockedCosmetics.includes(item.id);
            const active = equippedCosmetic === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={!owned}
                onClick={() => equipCosmetic(item.id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-teal-500 bg-teal-50 text-teal-900 ring-1 ring-teal-500/30 dark:bg-teal-500/20 dark:text-teal-100'
                    : owned
                    ? 'border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-[var(--cb-text)] hover:border-teal-400'
                    : 'cursor-not-allowed border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-[var(--cb-text-muted)] opacity-60'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: item.accent }}
                />
                <span>{item.name}</span>
                {active && <span className="text-[10px]">✓</span>}
                {!owned && <Lock className="h-3 w-3" />}
              </button>
            );
          })}
        </div>
      </section>

      {/* Unlocked Milestones (Click to Pin Showcase Trophy!) */}
      <section className="no-print rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-4 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-[var(--cb-text)]">
            Unlocked Milestones &amp; Showcase Trophy
          </h2>
          <span className="text-xs text-[var(--cb-text-muted)]">
            Click any unlocked badge to pin it on your Hero Banner
          </span>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {graduation.achievements.map((ach) => {
            const Icon = BADGE_ICONS[ach.iconName];
            const isFeatured = featuredAchievement?.id === ach.id;
            return (
              <button
                key={ach.id}
                type="button"
                disabled={!ach.unlocked}
                onClick={() => setFeaturedAchievement(ach.id)}
                className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition ${
                  isFeatured
                    ? 'border-amber-400 bg-amber-50/70 ring-1 ring-amber-400/50 dark:border-amber-400/60 dark:bg-amber-500/15'
                    : ach.unlocked
                    ? 'border-emerald-200 bg-emerald-50/50 hover:border-emerald-400 dark:border-emerald-500/35 dark:bg-emerald-500/15'
                    : 'cursor-not-allowed border-[var(--cb-border)] bg-[var(--cb-surface-alt)] opacity-75'
                }`}
              >
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    isFeatured
                      ? 'bg-amber-500 text-slate-950'
                      : ach.unlocked
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                  }`}
                >
                  {ach.unlocked ? (
                    <Icon className="h-4 w-4" />
                  ) : (
                    <Lock className="h-4 w-4" />
                  )}
                </div>
                <div className="min-w-0 flex-1 text-xs">
                  <div className="flex items-center justify-between gap-1">
                    <p className="font-display font-bold text-[var(--cb-text)]">
                      {ach.title}
                    </p>
                    {isFeatured && (
                      <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-amber-500 px-1.5 py-0.5 text-[9px] font-bold text-slate-950">
                        <Pin className="h-2.5 w-2.5" /> Pinned
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[var(--cb-text-muted)]">
                    {ach.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Anxiety-to-Confidence SVG Growth Chart */}
      <section className="no-print min-w-0 rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-4 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--cb-text)]">
              Anxiety-to-Confidence Growth Trajectory
            </h2>
            <p className="text-xs text-[var(--cb-text-muted)]">
              Hover or tap any month to inspect {learner.preferredName}&apos;s emotional milestone
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Confidence
            </span>
            <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-300">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Anxiety
            </span>
          </div>
        </div>

        {points.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-[var(--cb-border)] p-8 text-center text-xs text-[var(--cb-text-muted)]">
            Log a Mood Pulse in <strong>Mentor Check-In</strong> to start plotting your growth journey!
          </div>
        ) : (
          <>
            <div className="mt-4 overflow-x-auto">
              <svg
                viewBox={`0 0 ${width} ${height}`}
                className="h-56 w-full min-w-[460px]"
                role="img"
                aria-label="Anxiety to Confidence Growth Chart"
              >
                <defs>
                  <linearGradient id="confGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10B981" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#10B981" stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                {[2, 4, 6, 8, 10].map((tick) => {
                  const y = getY(tick);
                  return (
                    <g key={tick}>
                      <line
                        x1={padX}
                        y1={y}
                        x2={width - padX}
                        y2={y}
                        className="stroke-slate-200 dark:stroke-slate-700/80"
                        strokeDasharray="4 4"
                      />
                      <text
                        x={padX - 10}
                        y={y + 4}
                        textAnchor="end"
                        className="fill-slate-500 text-[11px] dark:fill-slate-400"
                      >
                        {tick}
                      </text>
                    </g>
                  );
                })}
                {confidenceArea && <path d={confidenceArea} fill="url(#confGrad)" />}
                <path
                  d={confidencePath}
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d={anxietyPath}
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth="3"
                  strokeDasharray="6 4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {points.map((pt, idx) => {
                  const cx = getX(idx);
                  const cyConf = getY(pt.confidence);
                  const cyAnx = getY(pt.anxiety);
                  const isActive = hoveredIdx === idx;
                  return (
                    <g
                      key={pt.month}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onClick={() => setHoveredIdx(idx)}
                    >
                      <line
                        x1={cx}
                        y1={padY}
                        x2={cx}
                        y2={padY + plotH}
                        className={
                          isActive
                            ? 'stroke-slate-300 dark:stroke-slate-600'
                            : 'stroke-transparent'
                        }
                        strokeWidth="1.5"
                      />
                      <circle
                        cx={cx}
                        cy={cyAnx}
                        r={isActive ? 6.5 : 4.5}
                        className="fill-white dark:fill-slate-900"
                        stroke="#F59E0B"
                        strokeWidth="2.5"
                      />
                      <circle
                        cx={cx}
                        cy={cyConf}
                        r={isActive ? 6.5 : 4.5}
                        fill="#10B981"
                        className="stroke-white dark:stroke-slate-900"
                        strokeWidth="2"
                      />
                      <text
                        x={cx}
                        y={height - 4}
                        textAnchor="middle"
                        className={`text-[11px] font-semibold ${
                          isActive
                            ? 'fill-slate-900 dark:fill-white'
                            : 'fill-slate-500 dark:fill-slate-400'
                        }`}
                      >
                        {pt.month}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
            {activePoint && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-4 py-2.5 text-xs">
                <div>
                  <span className="font-bold text-[var(--cb-text)]">
                    {activePoint.month} ({activePoint.moodLabel}):
                  </span>{' '}
                  <span className="text-[var(--cb-text-muted)]">
                    {activePoint.milestone}
                  </span>
                </div>
                <div className="flex gap-3 font-semibold">
                  <span className="text-emerald-700 dark:text-emerald-300">
                    Confidence {activePoint.confidence}/10
                  </span>
                  <span className="text-amber-700 dark:text-amber-300">
                    Anxiety {activePoint.anxiety}/10
                  </span>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
};
