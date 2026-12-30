import React, { useMemo, useState } from 'react';
import { Compass, Lock, Map, Minimize2, Navigation } from 'lucide-react';
import type { QuarterId } from '../../../shared/game/progressionEngine';
import type { LearningModule } from '../../../shared/types/ecr';
import {
  SKY_BRIDGES,
  SKY_ISLANDS,
  SKY_ISLAND_MAP,
  getIslandMapPolygon,
  worldToMapCoords,
} from '../data/skyAcademyMap';

interface SkillAcademyMinimapProps {
  modules: LearningModule[];
  activeModuleId: string;
  quarterUnlocks: Record<QuarterId, { unlocked: boolean; reason: string }>;
  sessionTrailIds: string[];
  nextQuestModuleId: string | null;
  /** Directly mutated at 60fps from the 3D RAF loop (zero React re-renders). */
  owlMarkerRef: React.RefObject<SVGGElement | null>;
  initialOwlPos: { mx: number; my: number };
  sonarEnabled?: boolean;
  onFlyToIsland: (moduleId: string, openOnArrival?: boolean) => void;
  onLockedIslandClick: (moduleId: string, reason: string) => void;
}

export const SkillAcademyMinimap: React.FC<SkillAcademyMinimapProps> = ({
  modules,
  activeModuleId,
  quarterUnlocks,
  sessionTrailIds,
  nextQuestModuleId,
  owlMarkerRef,
  initialOwlPos,
  sonarEnabled = false,
  onFlyToIsland,
  onLockedIslandClick,
}) => {
  const [collapsed, setCollapsed] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );

  const moduleMap = useMemo(() => {
    const map: Record<string, LearningModule> = {};
    modules.forEach((m) => {
      map[m.id] = m;
    });
    return map;
  }, [modules]);

  const completedCount = useMemo(
    () => modules.filter((m) => m.status === 'completed').length,
    [modules]
  );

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
    const pts: string[] = [];
    sessionTrailIds.forEach((id) => {
      const node = SKY_ISLAND_MAP[id];
      if (!node) return;
      const { mx, my } = worldToMapCoords(node.position[0], node.position[2]);
      pts.push(`${mx.toFixed(1)},${my.toFixed(1)}`);
    });
    return pts.join(' ');
  }, [sessionTrailIds]);

  const activeNode = SKY_ISLAND_MAP[activeModuleId] ?? SKY_ISLANDS[0];

  if (collapsed) {
    return (
      <div className="absolute top-3 right-3 z-20">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          aria-label="Open Coastal Archipelago Minimap"
          className="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-slate-950/80 px-3.5 py-2 text-xs font-bold text-white shadow-lg backdrop-blur-md transition hover:scale-[1.02] hover:bg-slate-900/90"
        >
          <Map className="h-4 w-4 text-cyan-300" />
          <span>Sky Map</span>
          <span className="rounded-full bg-teal-500/30 px-2 py-0.5 text-[10px] font-bold text-teal-200">
            {completedCount}/{modules.length}
          </span>
        </button>
      </div>
    );
  }

  return (
    <aside
      aria-label="Skill Academy Satellite Minimap"
      className="absolute top-3 right-3 z-20 w-[min(204px,calc(100%-1.5rem))] overflow-hidden rounded-2xl border border-cyan-300/30 bg-slate-950/85 text-white shadow-xl backdrop-blur-md sm:w-[252px]"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
        <div className="flex items-center gap-1.5">
          <Compass className="h-3.5 w-3.5 text-cyan-300" />
          <span className="font-display text-xs font-bold tracking-tight text-white">
            Archipelago Radar
          </span>
          <span className="rounded-full bg-emerald-500/25 px-1.5 py-0.5 text-[10px] font-bold text-emerald-200">
            {completedCount}/{modules.length}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setCollapsed(true)}
          aria-label="Collapse minimap"
          title="Collapse minimap"
          className="flex h-6 w-6 items-center justify-center rounded-lg text-slate-300 transition hover:bg-white/10 hover:text-white"
        >
          <Minimize2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Satellite Coastal Archipelago SVG Map */}
      <div className="relative px-2.5 pt-2 pb-1.5">
        <svg
          viewBox="0 0 100 100"
          className="h-[172px] w-full select-none rounded-xl border border-cyan-400/25 bg-[#123d5e]"
          role="img"
          aria-label="Satellite minimap showing 12 coastal islands, bridges, and live Aero-Owl position"
        >
          <defs>
            <radialGradient id="miniOceanGrad" cx="50%" cy="50%" r="60%">
              <stop offset="0%" stopColor="#1e6091" />
              <stop offset="100%" stopColor="#0b2842" />
            </radialGradient>
          </defs>
          <rect width="100" height="100" fill="url(#miniOceanGrad)" />

          {/* Subtle maritime radar grid */}
          <circle
            cx="50"
            cy="50"
            r="44"
            fill="none"
            stroke="rgba(186,230,253,0.14)"
            strokeWidth="0.45"
            strokeDasharray="2 2"
          />

          {/* Inter-Island Suspension & Arch Bridges */}
          {projectedBridges.map((br) => (
            <line
              key={br.id}
              x1={br.x1}
              y1={br.y1}
              x2={br.x2}
              y2={br.y2}
              stroke="rgba(226, 232, 240, 0.55)"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          ))}

          {/* Golden Dashed Quest Route */}
          {projectedIslands.map((island, idx) => {
            if (idx === projectedIslands.length - 1) return null;
            const next = projectedIslands[idx + 1];
            const mod = moduleMap[island.moduleId];
            const nextUnlocked = quarterUnlocks[next.quarter]?.unlocked ?? false;
            const done = mod?.status === 'completed';

            return (
              <line
                key={`route-${island.moduleId}`}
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
                strokeWidth={done ? '0.9' : '0.65'}
                strokeDasharray={nextUnlocked ? '1.6 1.2' : '1 1.5'}
              />
            );
          })}

          {/* Session Breadcrumb Flight Trail */}
          {sessionTrailIds.length > 1 && (
            <polyline
              points={trailPolyline}
              fill="none"
              stroke="#fef08a"
              strokeWidth="1.0"
              strokeDasharray="1.8 1.2"
              opacity="0.9"
            />
          )}

          {/* 12 Unique Sculpted Coastal Island Polygons & Clickable Quest Badges */}
          {projectedIslands.map((island) => {
            const mod = moduleMap[island.moduleId];
            const gate = quarterUnlocks[island.quarter] ?? {
              unlocked: true,
              reason: '',
            };
            const isCompleted = mod?.status === 'completed';
            const isActive = island.moduleId === activeModuleId;

            const badgeColor = !gate.unlocked
              ? '#475569'
              : isCompleted
              ? '#10b981'
              : isActive
              ? '#f59e0b'
              : '#0ea5e9';

            return (
              <g
                key={island.moduleId}
                className="cursor-pointer"
                onClick={() => {
                  if (!gate.unlocked) {
                    onLockedIslandClick(island.moduleId, gate.reason);
                  } else {
                    onFlyToIsland(island.moduleId, true);
                  }
                }}
              >
                <title>
                  {gate.unlocked
                    ? `M${island.monthNumber} · ${island.islandName}${
                        isCompleted ? ' (Completed)' : ''
                      } — Click to fly`
                    : `Locked: ${gate.reason}`}
                </title>

                {/* Turquoise shallow-water shelf + lush island landmass */}
                <polygon
                  points={island.polygon}
                  fill={gate.unlocked ? '#38bdf8' : '#334155'}
                  fillOpacity={gate.unlocked ? 0.28 : 0.2}
                  stroke={gate.unlocked ? '#bae6fd' : '#64748b'}
                  strokeWidth="0.9"
                  strokeOpacity={gate.unlocked ? 0.42 : 0.25}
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
                  stroke={isActive ? '#fbbf24' : '#d6cbb9'}
                  strokeWidth={isActive ? '0.9' : '0.45'}
                />

                {/* Pulsing target halo on active island */}
                {isActive && gate.unlocked && (
                  <circle
                    cx={island.mx}
                    cy={island.my}
                    r="5.0"
                    fill="none"
                    stroke="#fbbf24"
                    strokeWidth="0.7"
                    opacity="0.95"
                  >
                    <animate
                      attributeName="r"
                      values="3.8;5.8;3.8"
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

                {/* Locked outer dashed ring */}
                {!gate.unlocked && (
                  <circle
                    cx={island.mx}
                    cy={island.my}
                    r="3.8"
                    fill="none"
                    stroke="#cbd5e1"
                    strokeWidth="0.45"
                    strokeDasharray="1.1 0.9"
                    opacity="0.7"
                  />
                )}

                {/* Quest Medallion Pin */}
                <circle
                  cx={island.mx}
                  cy={island.my}
                  r={isActive ? '3.1' : '2.6'}
                  fill={badgeColor}
                  stroke="#ffffff"
                  strokeWidth="0.55"
                />
                <text
                  x={island.mx}
                  y={island.my + 1.0}
                  textAnchor="middle"
                  fontSize="2.7"
                  fontWeight="800"
                  fill="#ffffff"
                >
                  {!gate.unlocked ? '×' : isCompleted ? '✓' : isActive ? '★' : '!'}
                </text>
              </g>
            );
          })}

          {/* 60fps Live Rotating Aero-Owl Directional Chevron (Zero React Re-Renders) */}
          <g
            ref={owlMarkerRef}
            transform={`translate(${initialOwlPos.mx.toFixed(1)}, ${initialOwlPos.my.toFixed(1)}) rotate(0)`}
            pointerEvents="none"
          >
            {sonarEnabled && (
              <circle r="4.5" fill="none" stroke="#22d3ee" strokeWidth="0.7" opacity="0.85">
                <animate
                  attributeName="r"
                  values="3.5;13;3.5"
                  dur="2.4s"
                  repeatCount="indefinite"
                />
                <animate
                  attributeName="opacity"
                  values="0.85;0;0.85"
                  dur="2.4s"
                  repeatCount="indefinite"
                />
              </circle>
            )}
            <circle r="4.8" fill={sonarEnabled ? 'rgba(168, 85, 247, 0.34)' : 'rgba(56, 189, 248, 0.32)'} />
            <path
              d="M 0,-4.4 L 3.4,2.8 L 0,1.2 L -3.4,2.8 Z"
              fill="#ffffff"
              stroke="#0f172a"
              strokeWidth="0.75"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      </div>

      {/* Footer: Current Coastal Island & 1-Click Next Quest Autopilot */}
      <div className="space-y-2 border-t border-white/10 px-3 py-2">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="truncate font-semibold text-cyan-200">
            M{activeNode.monthNumber} · {activeNode.islandName}
          </span>
          {!quarterUnlocks[activeNode.quarter]?.unlocked && (
            <Lock className="h-3 w-3 shrink-0 text-slate-400" />
          )}
        </div>

        {nextQuestModuleId && (
          <button
            type="button"
            onClick={() => onFlyToIsland(nextQuestModuleId, true)}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-teal-500 px-2.5 py-1.5 text-[11px] font-bold text-slate-950 shadow-xs transition hover:bg-teal-400"
          >
            <Navigation className="h-3 w-3" />
            <span>Fly to Next Quest</span>
          </button>
        )}

        <div className="flex items-center justify-between text-[9px] text-slate-300">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-emerald-400" /> Done
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-amber-400" /> Active
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-sky-400" /> Ready
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-slate-500" /> Locked
          </span>
        </div>
      </div>
    </aside>
  );
};
