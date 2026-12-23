import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Lock,
  Navigation,
  Sparkles,
} from 'lucide-react';
import type { QuarterId } from '../../../shared/game/progressionEngine';
import type { AeroOwlAppearance, LearningModule } from '../../../shared/types/ecr';
import { resolveAeroOwlColors } from '../../../shared/game/aeroOwlPalette';
import { getColorTheme } from '../../../shared/theme/themes';
import {
  SKY_BRIDGES,
  SKY_ISLANDS,
  SKY_ISLAND_MAP,
  getIslandMapPolygon,
  worldToMapCoords,
} from '../data/skyAcademyMap';
import { MODULE_RICH_CONTENT } from '../data/curriculumContent';
import { soundEngine } from '../../../shared/utils/soundEngine';
import { FocusHeartsBadge } from '../../../shared/components/FocusHeartsBadge';
import { useMockStore } from '../../../shared/store/mockStore';

interface SkillAcademy2DMapProps {
  modules: LearningModule[];
  activeModuleId: string;
  quarterUnlocks: Record<QuarterId, { unlocked: boolean; reason: string }>;
  sessionTrailIds: string[];
  nextQuestModuleId: string | null;
  soundEnabled: boolean;
  owlAppearance?: AeroOwlAppearance;
  onArriveAtIsland: (moduleId: string, openQuest: boolean) => void;
  onLockedIslandClick: (moduleId: string, reason: string) => void;
}

/**
 * Interactive 2D Coastal Archipelago Flight Map for Simple 2D Mode (`rewards.reducedMotion3D`)
 * or environments without WebGL. Mirrors all 12 unique sculpted coastal islands,
 * 10 suspension/archway bridges, and the soaring azure-and-gold Hero Aero-Owl.
 */
export const SkillAcademy2DMap: React.FC<SkillAcademy2DMapProps> = ({
  modules,
  activeModuleId,
  quarterUnlocks,
  sessionTrailIds,
  nextQuestModuleId,
  soundEnabled,
  owlAppearance,
  onArriveAtIsland,
  onLockedIslandClick,
}) => {
  const activeNode = SKY_ISLAND_MAP[activeModuleId] ?? SKY_ISLANDS[0];
  const initialPos = worldToMapCoords(activeNode.position[0], activeNode.position[2]);

  const [owlPos, setOwlPos] = useState<{ mx: number; my: number; angle: number }>({
    mx: initialPos.mx,
    my: initialPos.my,
    angle: 0,
  });
  const [isFlying, setIsFlying] = useState(false);
  const flightRafRef = useRef<number | null>(null);
  const owlPosRef = useRef(owlPos);
  owlPosRef.current = owlPos;

  useEffect(() => {
    return () => {
      if (flightRafRef.current !== null) {
        cancelAnimationFrame(flightRafRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (isFlying) return;
    const node = SKY_ISLAND_MAP[activeModuleId] ?? SKY_ISLANDS[0];
    const pos = worldToMapCoords(node.position[0], node.position[2]);
    setOwlPos((prev) =>
      Math.hypot(prev.mx - pos.mx, prev.my - pos.my) > 0.5
        ? { mx: pos.mx, my: pos.my, angle: 0 }
        : prev
    );
  }, [activeModuleId, isFlying]);

  const moduleMap = useMemo(() => {
    const map: Record<string, LearningModule> = {};
    modules.forEach((m) => {
      map[m.id] = m;
    });
    return map;
  }, [modules]);

  const projectedIslands = useMemo(
    () =>
      SKY_ISLANDS.map((node) => ({
        ...node,
        ...worldToMapCoords(node.position[0], node.position[2]),
        polygon: getIslandMapPolygon(node),
      })),
    []
  );

  const projectedBridges = useMemo(
    () =>
      SKY_BRIDGES.map((br) => {
        const a = SKY_ISLAND_MAP[br.fromModuleId];
        const b = SKY_ISLAND_MAP[br.toModuleId];
        if (!a || !b) return null;
        const p1 = worldToMapCoords(a.position[0], a.position[2]);
        const p2 = worldToMapCoords(b.position[0], b.position[2]);
        return { id: br.id, x1: p1.mx, y1: p1.my, x2: p2.mx, y2: p2.my };
      }).filter((x): x is NonNullable<typeof x> => Boolean(x)),
    []
  );

  const trailPolyline = useMemo(() => {
    return sessionTrailIds
      .map((id) => {
        const node = SKY_ISLAND_MAP[id];
        if (!node) return null;
        const { mx, my } = worldToMapCoords(node.position[0], node.position[2]);
        return `${mx.toFixed(1)},${my.toFixed(1)}`;
      })
      .filter(Boolean)
      .join(' ');
  }, [sessionTrailIds]);

  const flyToModule = (targetId: string, openOnArrival = true) => {
    const targetNode = SKY_ISLAND_MAP[targetId];
    if (!targetNode) return;
    const gate = quarterUnlocks[targetNode.quarter];
    if (gate && !gate.unlocked) {
      onLockedIslandClick(targetId, gate.reason);
      return;
    }

    const start = { ...owlPosRef.current };
    const end = worldToMapCoords(targetNode.position[0], targetNode.position[2]);
    const dist = Math.hypot(end.mx - start.mx, end.my - start.my);

    if (dist < 1.2) {
      onArriveAtIsland(targetId, openOnArrival);
      return;
    }

    if (flightRafRef.current !== null) {
      cancelAnimationFrame(flightRafRef.current);
    }

    soundEngine.wingFlap(soundEnabled);
    setIsFlying(true);

    const midX = (start.mx + end.mx) * 0.5;
    const midY = (start.my + end.my) * 0.5 - Math.min(12, dist * 0.25);
    const durationMs = Math.max(550, Math.min(1150, dist * 16));
    const startTime = performance.now();

    const tick = (now: number) => {
      const rawT = Math.min(1, (now - startTime) / durationMs);
      const t = rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2;
      const omt = 1 - t;

      const mx = omt * omt * start.mx + 2 * omt * t * midX + t * t * end.mx;
      const my = omt * omt * start.my + 2 * omt * t * midY + t * t * end.my;

      const dx = 2 * omt * (midX - start.mx) + 2 * t * (end.mx - midX);
      const dy = 2 * omt * (midY - start.my) + 2 * t * (end.my - midY);
      const angle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;

      setOwlPos({ mx, my, angle });

      if (rawT < 1) {
        flightRafRef.current = requestAnimationFrame(tick);
      } else {
        flightRafRef.current = null;
        setIsFlying(false);
        soundEngine.islandLand(soundEnabled);
        onArriveAtIsland(targetId, openOnArrival);
      }
    };

    flightRafRef.current = requestAnimationFrame(tick);
  };

  const role = useMockStore((s) => s.role);
  const colorThemeId = useMockStore((s) => s.appearance?.colorTheme);
  const storeOwlAppearance = useMockStore((s) => s.ecr.learner.owlAppearance);
  const activeTheme = getColorTheme(colorThemeId);
  const owlColors = useMemo(
    () =>
      resolveAeroOwlColors(owlAppearance ?? storeOwlAppearance, {
        primaryHex: activeTheme.tokens.primary,
        accentHex: activeTheme.tokens.accent,
        isHalloween: activeTheme.id === 'halloween',
      }),
    [owlAppearance, storeOwlAppearance, activeTheme]
  );
  const completedCount = modules.filter((m) => m.status === 'completed').length;
  const activeMod = moduleMap[activeModuleId] ?? modules[0];
  const activeMission = MODULE_RICH_CONTENT[activeMod.id]?.questMission;

  return (
    <div className="relative overflow-hidden rounded-3xl border border-[var(--cb-border)] bg-gradient-to-b from-sky-950 via-slate-900 to-cyan-950 p-4 text-white shadow-sm sm:p-5">
      {/* Top Bar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-cyan-200 backdrop-blur-xs">
            <Compass className="h-3.5 w-3.5" />
            2D Coastal Archipelago Flight Map
          </span>
          <span className="rounded-full bg-emerald-500/20 px-2.5 py-1 text-xs font-bold text-emerald-200">
            {completedCount}/{modules.length} Quests Complete
          </span>
          {role !== 'doctor' && (
            <FocusHeartsBadge variant="compact" surface="dark-hud" />
          )}
        </div>

        <button
          type="button"
          onClick={() => flyToModule(nextQuestModuleId ?? activeModuleId, true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-teal-400 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-sm transition hover:bg-teal-300"
        >
          <Navigation className="h-3.5 w-3.5" />
          <span>{nextQuestModuleId ? 'Fly to Next Quest' : 'Open Active Island'}</span>
        </button>
      </div>

      {/* Interactive Coastal Archipelago SVG Canvas */}
      <div className="relative overflow-hidden rounded-2xl border border-cyan-300/25 bg-[#0e3656]">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="xMidYMid meet"
          className="h-[390px] w-full select-none sm:h-[460px]"
          role="img"
          aria-label="Interactive 2D Coastal Archipelago with 12 unique islands and bridges"
        >
          <defs>
            <radialGradient id="ocean2DGrad" cx="50%" cy="48%" r="60%">
              <stop offset="0%" stopColor="#1d6a9c" />
              <stop offset="100%" stopColor="#0a2540" />
            </radialGradient>
          </defs>
          <rect width="100" height="100" fill="url(#ocean2DGrad)" />

          {/* Connecting Suspension & Viaduct Bridges */}
          {projectedBridges.map((br) => (
            <line
              key={br.id}
              x1={br.x1}
              y1={br.y1}
              x2={br.x2}
              y2={br.y2}
              stroke="rgba(226, 232, 240, 0.52)"
              strokeWidth="1.25"
              strokeLinecap="round"
            />
          ))}

          {/* Golden Dashed Flight Paths */}
          {projectedIslands.map((island, idx) => {
            if (idx === projectedIslands.length - 1) return null;
            const next = projectedIslands[idx + 1];
            const mod = moduleMap[island.moduleId];
            const nextUnlocked = quarterUnlocks[next.quarter]?.unlocked ?? false;
            const done = mod?.status === 'completed';

            return (
              <line
                key={`2d-route-${island.moduleId}`}
                x1={island.mx}
                y1={island.my}
                x2={next.mx}
                y2={next.my}
                stroke={
                  done
                    ? '#34d399'
                    : nextUnlocked
                    ? 'rgba(251, 191, 36, 0.72)'
                    : 'rgba(148, 163, 184, 0.25)'
                }
                strokeWidth={done ? '0.85' : '0.6'}
                strokeDasharray={nextUnlocked ? '1.6 1.2' : '1 1.6'}
              />
            );
          })}

          {/* Session Breadcrumb Trail */}
          {sessionTrailIds.length > 1 && (
            <polyline
              points={trailPolyline}
              fill="none"
              stroke={owlColors.trailPrimary}
              strokeWidth="1.0"
              strokeDasharray="2 1.4"
              opacity="0.92"
            />
          )}

          {/* 12 Unique Sculpted Coastal Islands */}
          {projectedIslands.map((island) => {
            const mod = moduleMap[island.moduleId];
            const gate = quarterUnlocks[island.quarter] ?? {
              unlocked: true,
              reason: '',
            };
            const isCompleted = mod?.status === 'completed';
            const isActive = island.moduleId === activeModuleId;

            return (
              <g
                key={island.moduleId}
                className="cursor-pointer"
                onClick={() => flyToModule(island.moduleId, true)}
              >
                <title>
                  {gate.unlocked
                    ? `M${island.monthNumber}: ${island.islandName} — Click to fly & open quest`
                    : `Locked: ${gate.reason}`}
                </title>

                {/* Shallow water foam & lush organic island landmass */}
                <polygon
                  points={island.polygon}
                  fill={gate.unlocked ? '#38bdf8' : '#334155'}
                  fillOpacity={gate.unlocked ? 0.28 : 0.18}
                  stroke={gate.unlocked ? '#bae6fd' : '#64748b'}
                  strokeWidth="1.2"
                  strokeOpacity={gate.unlocked ? 0.35 : 0.25}
                />
                <polygon
                  points={island.polygon}
                  fill={
                    !gate.unlocked
                      ? '#475569'
                      : isCompleted
                      ? '#2f9e66'
                      : '#458e67'
                  }
                  stroke={isActive ? '#fbbf24' : '#e2d8c7'}
                  strokeWidth={isActive ? '0.9' : '0.45'}
                />

                {isActive && gate.unlocked && (
                  <circle
                    cx={island.mx}
                    cy={island.my}
                    r="5.6"
                    fill="none"
                    stroke="#fbbf24"
                    strokeWidth="0.7"
                  >
                    <animate
                      attributeName="r"
                      values="4.4;6.6;4.4"
                      dur="1.8s"
                      repeatCount="indefinite"
                    />
                    <animate
                      attributeName="opacity"
                      values="0.95;0.25;0.95"
                      dur="1.8s"
                      repeatCount="indefinite"
                    />
                  </circle>
                )}

                <circle
                  cx={island.mx}
                  cy={island.my}
                  r="3.1"
                  fill={
                    !gate.unlocked
                      ? '#475569'
                      : isCompleted
                      ? '#10b981'
                      : isActive
                      ? '#f59e0b'
                      : '#0ea5e9'
                  }
                  stroke="#ffffff"
                  strokeWidth={isActive ? '0.8' : '0.5'}
                />

                <text
                  x={island.mx}
                  y={island.my + 1.1}
                  textAnchor="middle"
                  fontSize="2.5"
                  fontWeight="800"
                  fill="#ffffff"
                >
                  {gate.unlocked ? (isCompleted ? '✓' : isActive ? '★' : '!') : '🔒'}
                </text>

                <text
                  x={island.mx}
                  y={island.my + 6.8}
                  textAnchor="middle"
                  fontSize="2.35"
                  fontWeight="700"
                  fill={gate.unlocked ? '#f8fafc' : '#94a3b8'}
                >
                  {island.islandName}
                </text>
              </g>
            );
          })}

          {/* Stylized Customized Hero Owl Soaring Marker (+ Barn Owl Sonar Ping!) */}
          <g
            transform={`translate(${owlPos.mx.toFixed(1)}, ${owlPos.my.toFixed(
              1
            )}) rotate(${isFlying ? owlPos.angle.toFixed(1) : '0'})`}
            pointerEvents="none"
          >
            {owlAppearance?.species === 'barn_owl' && (
              <circle r="5" fill="none" stroke="#22d3ee" strokeWidth="0.8" opacity="0.85">
                <animate
                  attributeName="r"
                  values="4.5;14;4.5"
                  dur="2.6s"
                  repeatCount="indefinite"
                />
                <animate
                  attributeName="opacity"
                  values="0.85;0;0.85"
                  dur="2.6s"
                  repeatCount="indefinite"
                />
              </circle>
            )}
            <circle
              r="5.2"
              fill={owlAppearance?.naturalMode ? '#f5d08a' : owlColors.coreGlow}
              fillOpacity="0.3"
            />
            <path
              d={
                isFlying
                  ? 'M 0,-4.4 L 6.2,1.1 L 1.8,1.5 L 0,3.8 L -1.8,1.5 L -6.2,1.1 Z'
                  : 'M 0,-3.8 L 3.8,1.6 L 1.3,1.2 L 0,3.2 L -1.3,1.2 L -3.8,1.6 Z'
              }
              fill={owlAppearance?.naturalMode ? '#b39268' : owlColors.wingtips}
              stroke={owlAppearance?.naturalMode ? '#e6b87c' : owlColors.accent}
              strokeWidth="0.7"
              strokeLinejoin="round"
            />
            <circle
              cx="0"
              cy="-0.6"
              r="1.4"
              fill={owlAppearance?.naturalMode ? '#4a3625' : owlColors.body}
            />
          </g>
        </svg>
      </div>

      {/* Active Island Footer Bar */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-xs">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-amber-300">
              Perched at M{activeMod.monthNumber} · {activeNode.islandName}
            </span>
            {activeMod.status === 'completed' ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/25 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                <CheckCircle2 className="h-3 w-3" /> Quest Complete
              </span>
            ) : !quarterUnlocks[activeMod.quarter]?.unlocked ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-600/40 px-2 py-0.5 text-[10px] font-bold text-slate-200">
                <Lock className="h-3 w-3" /> Locked Quarter
              </span>
            ) : null}
          </div>
          <p className="mt-0.5 truncate text-xs text-slate-200">
            {activeMission?.missionCodename ?? activeMod.title} — {activeMod.title}
          </p>
        </div>

        <button
          type="button"
          onClick={() => flyToModule(activeMod.id, true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>{activeMod.status === 'completed' ? 'Revisit Quest' : 'Open Quest'}</span>
        </button>
      </div>
    </div>
  );
};
