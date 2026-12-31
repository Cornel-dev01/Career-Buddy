import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpenCheck,
  Compass,
  Gamepad2,
  GanttChart,
  GraduationCap,
  LayoutList,
  Lock,
  Sparkles,
  X,
} from 'lucide-react';
import { computeEcrMetrics, useMockStore } from '../../../shared/store/mockStore';
import { computeStageUnlocks } from '../../../shared/game/progressionEngine';
import { StatusBadge } from '../../../shared/components/StatusBadge';
import { FocusHeartsBadge } from '../../../shared/components/FocusHeartsBadge';
import { RoomHintHotspot } from '../../onboarding';
import { SubjectAdvisorWidget } from './SubjectAdvisorWidget';
import { MoodleCourseWorkspace } from './MoodleCourseWorkspace';
import { LivingRoadmapTimeline } from './LivingRoadmapTimeline';
import { SkillAcademyMinimap } from './SkillAcademyMinimap';
import { SkillAcademy2DMap } from './SkillAcademy2DMap';
import { QuestMissionDrawer } from './QuestMissionDrawer';
import type { SkillAcademyFlightController } from './SkillAcademyWorld3D';
import {
  SKY_ISLANDS,
  SKY_ISLAND_MAP,
  worldToMapCoords,
} from '../data/skyAcademyMap';

const SkillAcademyWorld3D = React.lazy(() => import('./SkillAcademyWorld3D'));

type CurriculumTab = 'sky' | 'workspace' | 'roadmap' | 'advisor';

export const CurriculumView: React.FC = () => {
  const {
    ecr,
    rewards,
    role,
    resetCount,
    tourActive,
    setActiveIsland,
    syncHeartRegen,
  } = useMockStore();
  const { curriculum, diagnosis } = ecr;
  const metrics = computeEcrMetrics(ecr);
  const unlocks = computeStageUnlocks(ecr, rewards, role);
  const modules = curriculum.growthPlanModules;

  useEffect(() => {
    if (role !== 'doctor') {
      syncHeartRegen();
    }
  }, [role, syncHeartRegen]);

  // Learners default to Sky Academy (Play); Career Doctors default to clean Course List oversight
  const [activeTab, setActiveTab] = useState<CurriculumTab>(() =>
    role === 'doctor' ? 'workspace' : 'sky'
  );
  const prevRoleRef = useRef(role);
  useEffect(() => {
    if (prevRoleRef.current !== role) {
      prevRoleRef.current = role;
      setActiveTab(role === 'doctor' ? 'workspace' : 'sky');
      setQuestDrawerOpen(false);
    }
  }, [role]);

  // Resolve initial island: last visited unlocked island -> first unlocked incomplete -> mod-m1
  const resolveDefaultIsland = useCallback(() => {
    const lastId = curriculum.lastIslandId;
    if (lastId) {
      const mod = modules.find((m) => m.id === lastId);
      if (mod && unlocks.quarterUnlocks[mod.quarter]?.unlocked) {
        return mod.id;
      }
    }
    const nextMod = modules.find(
      (m) => unlocks.quarterUnlocks[m.quarter]?.unlocked && m.status !== 'completed'
    );
    return nextMod?.id ?? modules[0]?.id ?? 'mod-m1';
  }, [curriculum.lastIslandId, modules, unlocks.quarterUnlocks]);

  const [activeModuleId, setActiveModuleId] = useState<string>(resolveDefaultIsland);
  const [nearbyModuleId, setNearbyModuleId] = useState<string | null>(activeModuleId);
  const [questDrawerOpen, setQuestDrawerOpen] = useState(false);
  const [sessionTrailIds, setSessionTrailIds] = useState<string[]>(() => [
    resolveDefaultIsland(),
  ]);
  const [lockedNotice, setLockedNotice] = useState<string | null>(null);
  const [showFlightPad, setShowFlightPad] = useState(false);

  const flightControllerRef = useRef<SkillAcademyFlightController | null>(null);
  const owlMarkerRef = useRef<SVGGElement | null>(null);
  const compassLabelRef = useRef<HTMLSpanElement | null>(null);

  const selectedReports = diagnosis.reports.filter((r) => r.isSelectedPath);

  // If active island becomes locked (e.g. switching from Doctor -> Learner), snap owl to an unlocked island
  useEffect(() => {
    const mod = modules.find((m) => m.id === activeModuleId);
    if (mod && !unlocks.quarterUnlocks[mod.quarter]?.unlocked) {
      const safeId = resolveDefaultIsland();
      setActiveModuleId(safeId);
      setNearbyModuleId(safeId);
      setQuestDrawerOpen(false);
      flightControllerRef.current?.snapToModule(safeId);
    }
  }, [activeModuleId, modules, unlocks.quarterUnlocks, resolveDefaultIsland]);

  // Reset owl position and session trail cleanly whenever Demo Data is reset
  const prevResetRef = useRef(resetCount);
  useEffect(() => {
    if (prevResetRef.current !== resetCount) {
      prevResetRef.current = resetCount;
      const safeId = resolveDefaultIsland();
      setActiveModuleId(safeId);
      setNearbyModuleId(safeId);
      setSessionTrailIds([safeId]);
      setQuestDrawerOpen(false);
      setLockedNotice(null);
      flightControllerRef.current?.snapToModule(safeId);
    }
  }, [resetCount, resolveDefaultIsland]);

  const activeModule = useMemo(
    () => modules.find((m) => m.id === activeModuleId) ?? modules[0],
    [modules, activeModuleId]
  );

  const nextQuestModuleId = useMemo(() => {
    const nextIncomplete = modules.find(
      (m) => unlocks.quarterUnlocks[m.quarter]?.unlocked && m.status !== 'completed'
    );
    return nextIncomplete?.id ?? null;
  }, [modules, unlocks.quarterUnlocks]);

  const initialOwlPos = useMemo(() => {
    const node = SKY_ISLAND_MAP[activeModuleId] ?? SKY_ISLANDS[0];
    return worldToMapCoords(node.position[0], node.position[2]);
  }, [activeModuleId]);

  const recordSessionVisit = useCallback((moduleId: string) => {
    setSessionTrailIds((prev) => {
      if (prev[prev.length - 1] === moduleId) return prev;
      return [...prev.slice(-11), moduleId];
    });
  }, []);

  // Direct 60fps DOM mutation of Minimap owl marker & Compass heading (zero React re-renders!)
  const handleOwlPositionFrame = useCallback(
    (x: number, z: number, headingRad: number) => {
      const marker = owlMarkerRef.current;
      const deg = ((180 - (headingRad * 180) / Math.PI) % 360 + 360) % 360;
      if (marker) {
        const { mx, my } = worldToMapCoords(x, z);
        marker.setAttribute(
          'transform',
          `translate(${mx.toFixed(1)}, ${my.toFixed(1)}) rotate(${deg.toFixed(1)})`
        );
      }
      const compassEl = compassLabelRef.current;
      if (compassEl) {
        const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
        const cardinal = dirs[Math.round(deg / 45) % 8];
        compassEl.textContent = `${cardinal} · ${Math.round(deg)}°`;
      }
    },
    []
  );

  const handleArriveAtIsland = useCallback(
    (moduleId: string, shouldOpenQuest: boolean) => {
      setLockedNotice(null);
      setActiveModuleId(moduleId);
      setNearbyModuleId(moduleId);
      setActiveIsland(moduleId);
      recordSessionVisit(moduleId);
      if (shouldOpenQuest) {
        setQuestDrawerOpen(true);
      }
    },
    [setActiveIsland, recordSessionVisit]
  );

  const handleLockedIsland = useCallback((_moduleId: string, reason: string) => {
    setLockedNotice(reason);
  }, []);

  const handleFlyToIsland = useCallback(
    (moduleId: string, openOnArrival = true) => {
      setLockedNotice(null);
      if (rewards.reducedMotion3D) {
        handleArriveAtIsland(moduleId, openOnArrival);
        return;
      }
      if (flightControllerRef.current) {
        flightControllerRef.current.flyToModule(moduleId, openOnArrival);
      } else {
        handleArriveAtIsland(moduleId, openOnArrival);
      }
    },
    [rewards.reducedMotion3D, handleArriveAtIsland]
  );

  const handleFlyToNextFromDrawer = useCallback(
    (nextId: string) => {
      setQuestDrawerOpen(false);
      // Slight tick so drawer closes smoothly before takeoff animation starts
      window.setTimeout(() => {
        handleFlyToIsland(nextId, true);
      }, 120);
    },
    [handleFlyToIsland]
  );

  const promptModuleId = nearbyModuleId ?? activeModuleId;
  const promptIsland = SKY_ISLAND_MAP[promptModuleId] ?? SKY_ISLANDS[0];
  const promptModule = modules.find((m) => m.id === promptModuleId) ?? activeModule;

  const setVirtualFlight = (
    dir: 'forward' | 'backward' | 'left' | 'right' | 'glide',
    pressed: boolean
  ) => {
    flightControllerRef.current?.setVirtualInput({ [dir]: pressed });
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Compact Anti-Overwhelm Stage Header & Tab Switcher */}
      <section className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-3.5 shadow-xs sm:p-5">
        <div className="flex flex-col justify-between gap-3 sm:gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800 sm:px-3 sm:py-1 sm:text-xs dark:bg-teal-500/15 dark:text-teal-200">
                <BookOpenCheck className="h-3.5 w-3.5" />
                Stage 3 · Skill Academy
              </span>
              <StatusBadge status={curriculum.status} />
              {role === 'doctor' ? (
                <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800 dark:bg-teal-500/15 dark:text-teal-200">
                  Doctor Oversight View
                </span>
              ) : (
                <FocusHeartsBadge variant="compact" />
              )}
            </div>
            <h1 className="mt-2 font-display text-xl font-bold leading-tight text-[var(--cb-text)] sm:text-2xl">
              {curriculum.planTitle}
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-[var(--cb-text-muted)] sm:text-sm">
              {curriculum.planSubtitle}
            </p>

            {/* Selected Career Tags */}
            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-[var(--cb-text-muted)]">
                Tailored Paths:
              </span>
              {selectedReports.length === 0 ? (
                <span className="text-[var(--cb-text-muted)]">
                  Select 1–2 Primary Paths in Stage 2 (Career Explorer)
                </span>
              ) : (
                selectedReports.map((rep) => (
                  <span
                    key={rep.id}
                    className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-3 py-0.5 font-semibold text-teal-900 dark:border-teal-500/30 dark:bg-teal-500/15 dark:text-teal-200"
                  >
                    <Sparkles className="h-3 w-3" />
                    {rep.title}
                  </span>
                ))
              )}
            </div>
          </div>

          {/* Live Progress Bar + Doctor 1-Click Sky Preview */}
          <div className="flex flex-col gap-2 sm:min-w-[240px]">
            <div className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-3 sm:p-3.5">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-[var(--cb-text-muted)]">Skill Academy Progress</span>
                <span className="font-display text-sm font-bold text-teal-700 dark:text-teal-300">
                  {metrics.curriculumPercent}%
                </span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                <div
                  className="h-full rounded-full bg-teal-600 transition-all duration-300"
                  style={{ width: `${metrics.curriculumPercent}%` }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-[var(--cb-text-muted)]">
                {metrics.completedModules}/{metrics.totalModules}{' '}
                {role === 'doctor' ? 'modules completed' : 'quests completed · '}
                {role !== 'doctor' && (
                  <strong className="text-[var(--cb-text)]">{metrics.earnedXp} XP</strong>
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Clean Tab Switcher (Doctors see static oversight tabs only; no 3D Sky Academy) */}
        <div className="mt-3 flex flex-nowrap items-center gap-1.5 overflow-x-auto border-t border-[var(--cb-border)] pt-3 pb-0.5 sm:mt-4 sm:flex-wrap sm:gap-2 sm:pt-3.5">
          {role !== 'doctor' && (
            <button
              type="button"
              onClick={() => setActiveTab('sky')}
              className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-[11px] font-bold transition sm:min-h-[40px] sm:gap-2 sm:px-4 sm:py-2 sm:text-xs ${
                activeTab === 'sky'
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-[var(--cb-text)] hover:border-teal-400'
              }`}
            >
              <Compass className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>Sky Academy (Play)</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setActiveTab('workspace')}
            className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-[11px] font-bold transition sm:min-h-[40px] sm:gap-2 sm:px-4 sm:py-2 sm:text-xs ${
              activeTab === 'workspace'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-[var(--cb-text)] hover:border-teal-400'
            }`}
          >
            <LayoutList className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span>Course List</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('roadmap')}
            className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-[11px] font-bold transition sm:min-h-[40px] sm:gap-2 sm:px-4 sm:py-2 sm:text-xs ${
              activeTab === 'roadmap'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-[var(--cb-text)] hover:border-teal-400'
            }`}
          >
            <GanttChart className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span>1-Year Roadmap</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('advisor')}
            className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-[11px] font-bold transition sm:min-h-[40px] sm:gap-2 sm:px-4 sm:py-2 sm:text-xs ${
              activeTab === 'advisor'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-[var(--cb-text)] hover:border-teal-400'
            }`}
          >
            <GraduationCap className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span>Subject Advisor</span>
          </button>
        </div>
      </section>

      {/* TAB 1: SKY ACADEMY RPG FLIGHT ARENA (Learner only) */}
      {role !== 'doctor' && activeTab === 'sky' && (
        <section className="space-y-3">
          {rewards.reducedMotion3D ? (
            <RoomHintHotspot
              hintId="curriculum-2d"
              badge="2D Map tip"
              title="Tap an island to start a quest"
              description="Tap any unlocked island on the map to open its quest. You have 5 Focus Hearts—each one recharges in 1 hour if you need a breather."
            />
          ) : (
            <RoomHintHotspot
              hintId="curriculum-3d"
              badge="Flight tip"
              title="How to fly in Skill Academy"
              description="Use WASD or Arrow keys to fly, hold Space for a glide boost, and release mid-air to hover. Click the Sky Radar minimap to jump to islands, and remember your 5 Focus Hearts recharge every hour."
            />
          )}

          {rewards.reducedMotion3D ? (
            <SkillAcademy2DMap
              modules={modules}
              activeModuleId={activeModuleId}
              quarterUnlocks={unlocks.quarterUnlocks}
              sessionTrailIds={sessionTrailIds}
              nextQuestModuleId={nextQuestModuleId}
              soundEnabled={rewards.soundEnabled ?? true}
              owlAppearance={ecr.learner.owlAppearance}
              onArriveAtIsland={handleArriveAtIsland}
              onLockedIslandClick={handleLockedIsland}
            />
          ) : (
            <div className="relative overflow-hidden rounded-3xl border border-[var(--cb-border)] bg-slate-950 shadow-md">
              {/* Lazy-loaded Three.js 3D Sky Archipelago */}
              <Suspense
                fallback={
                  <div className="flex h-[500px] w-full flex-col items-center justify-center gap-3 bg-gradient-to-b from-sky-950 via-slate-900 to-teal-950 text-white sm:h-[580px] lg:h-[640px]">
                    <div className="h-10 w-10 animate-spin rounded-full border-4 border-teal-400 border-t-transparent" />
                    <p className="font-display text-sm font-bold text-teal-100">
                      Spreading your Great Horned Owl’s wings...
                    </p>
                  </div>
                }
              >
                <SkillAcademyWorld3D
                  modules={modules}
                  activeModuleId={activeModuleId}
                  quarterUnlocks={unlocks.quarterUnlocks}
                  equippedCosmetic={rewards.equippedCosmetic}
                  owlAppearance={ecr.learner.owlAppearance}
                  level={rewards.level}
                  soundEnabled={rewards.soundEnabled ?? true}
                  isQuestDrawerOpen={questDrawerOpen || tourActive}
                  controllerRef={flightControllerRef}
                  onOwlPositionFrame={handleOwlPositionFrame}
                  onArriveAtIsland={handleArriveAtIsland}
                  onSelectLockedIsland={handleLockedIsland}
                  onProximityChange={setNearbyModuleId}
                  fallback={
                    <SkillAcademy2DMap
                      modules={modules}
                      activeModuleId={activeModuleId}
                      quarterUnlocks={unlocks.quarterUnlocks}
                      sessionTrailIds={sessionTrailIds}
                      nextQuestModuleId={nextQuestModuleId}
                      soundEnabled={rewards.soundEnabled ?? true}
                      owlAppearance={ecr.learner.owlAppearance}
                      onArriveAtIsland={handleArriveAtIsland}
                      onLockedIslandClick={handleLockedIsland}
                    />
                  }
                />
              </Suspense>

              {/* Top-Left Compact HUD Pill (No Clutter) */}
              <div className="pointer-events-none absolute top-3 left-3 z-20 flex max-w-[calc(100%-150px)] flex-col gap-2 sm:max-w-[calc(100%-265px)]">
                <div className="pointer-events-auto inline-flex flex-wrap items-center gap-2 rounded-2xl border border-white/20 bg-slate-950/75 px-3.5 py-2 text-xs text-white shadow-lg backdrop-blur-md">
                  <span className="font-display font-bold text-cyan-300">
                    🦅 {ecr.learner.companionName || 'Aero-Owl'}
                  </span>
                  <span className="hidden text-slate-300 sm:inline">
                    · Click any beacon or steer with WASD · Space to Glide
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowFlightPad((p) => !p)}
                    aria-label="Toggle on-screen flight buttons"
                    title="Toggle touch/tablet flight pad"
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-bold transition ${
                      showFlightPad
                        ? 'bg-teal-500 text-slate-950'
                        : 'bg-white/10 text-teal-200 hover:bg-white/20'
                    }`}
                  >
                    <Gamepad2 className="h-3 w-3" />
                    <span>Flight Pad</span>
                  </button>
                </div>

                {/* Learner-only Focus Hearts stacked cleanly under companion pill */}
                <div className="pointer-events-auto self-start">
                  <FocusHeartsBadge variant="compact" surface="dark-hud" />
                </div>

                {/* Friendly Locked-Quarter Cloud Barrier Hint */}
                {lockedNotice && (
                  <div className="pointer-events-auto flex items-start gap-2 rounded-2xl border border-amber-300/40 bg-slate-950/85 px-3.5 py-2.5 text-xs text-amber-100 shadow-lg backdrop-blur-md">
                    <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                    <span className="flex-1 leading-snug">{lockedNotice}</span>
                    <button
                      type="button"
                      onClick={() => setLockedNotice(null)}
                      aria-label="Dismiss lock message"
                      className="text-slate-300 hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Anchored Collapsible Session Minimap (Inside 3D Container -> Zero Global Collision) */}
              <SkillAcademyMinimap
                modules={modules}
                activeModuleId={activeModuleId}
                quarterUnlocks={unlocks.quarterUnlocks}
                sessionTrailIds={sessionTrailIds}
                nextQuestModuleId={nextQuestModuleId}
                owlMarkerRef={owlMarkerRef}
                initialOwlPos={initialOwlPos}
                sonarEnabled={ecr.learner.owlAppearance?.species === 'barn_owl'}
                onFlyToIsland={handleFlyToIsland}
                onLockedIslandClick={handleLockedIsland}
              />

              {/* Optional Compact On-Screen Touch/Tablet Flight Pad */}
              {showFlightPad && (
                <div className="absolute bottom-4 left-4 z-20 rounded-2xl border border-white/20 bg-slate-950/80 p-2 text-white shadow-lg backdrop-blur-md select-none">
                  <div className="grid grid-cols-3 gap-1">
                    <div />
                    <button
                      type="button"
                      aria-label="Fly forward"
                      onPointerDown={() => setVirtualFlight('forward', true)}
                      onPointerUp={() => setVirtualFlight('forward', false)}
                      onPointerLeave={() => setVirtualFlight('forward', false)}
                      onPointerCancel={() => setVirtualFlight('forward', false)}
                      className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 hover:bg-teal-500/40 active:bg-teal-500"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <div />
                    <button
                      type="button"
                      aria-label="Bank left"
                      onPointerDown={() => setVirtualFlight('left', true)}
                      onPointerUp={() => setVirtualFlight('left', false)}
                      onPointerLeave={() => setVirtualFlight('left', false)}
                      onPointerCancel={() => setVirtualFlight('left', false)}
                      className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 hover:bg-teal-500/40 active:bg-teal-500"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Slow down"
                      onPointerDown={() => setVirtualFlight('backward', true)}
                      onPointerUp={() => setVirtualFlight('backward', false)}
                      onPointerLeave={() => setVirtualFlight('backward', false)}
                      onPointerCancel={() => setVirtualFlight('backward', false)}
                      className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 hover:bg-teal-500/40 active:bg-teal-500"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Bank right"
                      onPointerDown={() => setVirtualFlight('right', true)}
                      onPointerUp={() => setVirtualFlight('right', false)}
                      onPointerLeave={() => setVirtualFlight('right', false)}
                      onPointerCancel={() => setVirtualFlight('right', false)}
                      className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 hover:bg-teal-500/40 active:bg-teal-500"
                    >
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                  <button
                    type="button"
                    aria-label="Glide boost"
                    onPointerDown={() => setVirtualFlight('glide', true)}
                    onPointerUp={() => setVirtualFlight('glide', false)}
                    onPointerLeave={() => setVirtualFlight('glide', false)}
                    onPointerCancel={() => setVirtualFlight('glide', false)}
                    className="mt-1.5 flex w-full items-center justify-center gap-1 rounded-xl bg-cyan-500/25 py-1.5 font-game text-[10px] font-bold uppercase tracking-wider text-cyan-200 transition hover:bg-cyan-500/40 active:bg-cyan-400 active:text-slate-950"
                  >
                    <Sparkles className="h-3 w-3" />
                    <span>Hold to Glide</span>
                  </button>
                </div>
              )}

              {/* Bottom-Center Primary Quest Action + Live Coastal Compass Strip */}
              {promptModule && (
                <div className="pointer-events-none absolute inset-x-0 bottom-3.5 z-20 flex flex-col items-center gap-2 px-4">
                  <button
                    type="button"
                    onClick={() => handleFlyToIsland(promptModule.id, true)}
                    className="pointer-events-auto inline-flex items-center gap-2.5 rounded-2xl border border-amber-300/65 bg-slate-950/85 px-5 py-2.5 text-xs font-bold text-white shadow-xl backdrop-blur-md transition hover:scale-[1.02] hover:bg-slate-900"
                  >
                    <Sparkles className="h-4 w-4 text-amber-300" />
                    <span>
                      {nearbyModuleId ? 'Land & Open Quest' : 'Fly to Island'} · M
                      {promptIsland.monthNumber} {promptIsland.islandName}
                    </span>
                    <kbd className="hidden rounded-md bg-white/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-200 sm:inline">
                      E
                    </kbd>
                  </button>

                  {/* Reference-Inspired Minimal Live Compass & Controls Strip */}
                  <div className="hidden items-center gap-3 rounded-full border border-white/15 bg-slate-950/75 px-4 py-1 text-[11px] text-slate-200 shadow-md backdrop-blur-md sm:inline-flex">
                    <span className="inline-flex items-center gap-1.5 font-game font-bold text-cyan-300">
                      <Compass className="h-3.5 w-3.5 text-amber-300" />
                      <span ref={compassLabelRef}>N · 0°</span>
                    </span>
                    <span className="h-3 w-px bg-white/20" />
                    <span className="text-[10px] font-semibold tracking-wide text-slate-300">
                      <kbd className="rounded bg-white/10 px-1 py-0.5 text-white">W A S D</kbd> Steer ·{' '}
                      <kbd className="rounded bg-white/10 px-1 py-0.5 text-white">SPACE</kbd> Glide Boost
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Friendly Locked Notice below 2D map if triggered in 2D mode */}
          {rewards.reducedMotion3D && lockedNotice && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 shrink-0" />
                <span>{lockedNotice}</span>
              </div>
              <button
                type="button"
                onClick={() => setLockedNotice(null)}
                aria-label="Dismiss lock message"
                className="text-amber-700 hover:text-amber-950 dark:text-amber-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
        </section>
      )}

      {/* TAB 2: COURSE LIST (CLINICAL DEFAULT FOR CAREER DOCTORS) */}
      {activeTab === 'workspace' && <MoodleCourseWorkspace />}

      {/* TAB 3: LIVING 1-YEAR ROADMAP */}
      {activeTab === 'roadmap' && <LivingRoadmapTimeline />}

      {/* TAB 4: HIGH SCHOOL SUBJECT ADVISOR (PROGRESSIVE DISCLOSURE) */}
      {activeTab === 'advisor' && <SubjectAdvisorWidget />}

      {/* AWS CLOUD QUEST 4-STEP MISSION DRAWER */}
      {questDrawerOpen && activeModule && (
        <QuestMissionDrawer
          module={activeModule}
          nextQuestModuleId={nextQuestModuleId}
          onClose={() => setQuestDrawerOpen(false)}
          onFlyToNextQuest={handleFlyToNextFromDrawer}
        />
      )}
    </div>
  );
};
