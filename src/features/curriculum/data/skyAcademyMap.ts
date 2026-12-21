import type { QuarterId } from '../../../shared/game/progressionEngine';
import type { LearningModuleType } from '../../../shared/types/ecr';

export type IslandArchStyle =
  | 'cloud_nest_harbor'
  | 'cloud_data_plaza'
  | 'botanical_canal'
  | 'acoustic_cove'
  | 'biodome_waterfall'
  | 'compass_atoll'
  | 'wind_telemetry'
  | 'migration_bridge'
  | 'calm_studio'
  | 'horizon_spire'
  | 'vanguard_metropolis'
  | 'summit_citadel';

export interface SkyDistrictConfig {
  id: QuarterId;
  shortCode: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  name: string;
  subtitle: string;
  accentHex: string;
  accentNum: number;
  center: [number, number, number];
  radius: number;
}

export interface SkyIslandNode {
  moduleId: string;
  monthNumber: number;
  quarter: QuarterId;
  islandName: string;
  shortLabel: string;
  archStyle: IslandArchStyle;
  position: [number, number, number]; // [x, deckY, z] across the expansive coastal ocean
  perchOffset: [number, number, number]; // Where the Hero Aero-Owl perches on the landing plaza
  islandRadius: number;
  /** Distinct normalized organic coastline polygon ([dx, dz] multipliers of islandRadius) */
  coastShape: [number, number][];
  landmarkType: LearningModuleType;
}

export interface SkyBridgeSpan {
  id: string;
  fromModuleId: string;
  toModuleId: string;
  style: 'suspension' | 'viaduct' | 'arch';
}

export const SKY_DISTRICTS: SkyDistrictConfig[] = [
  {
    id: 'Q1: Foundation',
    shortCode: 'Q1',
    name: 'Cloud Harbor',
    subtitle: 'Foundations & Subject Alignment',
    accentHex: '#14b8a6',
    accentNum: 0x14b8a6,
    center: [-35, 1.8, 55],
    radius: 34,
  },
  {
    id: 'Q2: Exploration',
    shortCode: 'Q2',
    name: 'Eco-Dome Isles',
    subtitle: 'Empathy & Hands-On Exploration',
    accentHex: '#06b6d4',
    accentNum: 0x06b6d4,
    center: [49, 1.9, 37],
    radius: 34,
  },
  {
    id: 'Q3: Skill Building',
    shortCode: 'Q3',
    name: 'Wind & Bridge Bay',
    subtitle: 'Practical Skill Building',
    accentHex: '#38bdf8',
    accentNum: 0x38bdf8,
    center: [31, 1.9, -37],
    radius: 34,
  },
  {
    id: 'Q4: Portfolio & Readiness',
    shortCode: 'Q4',
    name: 'Vanguard Metropolis',
    subtitle: 'Portfolio Capstone & Readiness',
    accentHex: '#f59e0b',
    accentNum: 0xf59e0b,
    center: [-46, 2.2, -37],
    radius: 36,
  },
];

export const SKY_ISLANDS: SkyIslandNode[] = [
  // ======================== Q1: CLOUD HARBOR (South-West) ========================
  {
    moduleId: 'mod-m1',
    monthNumber: 1,
    quarter: 'Q1: Foundation',
    islandName: 'Cloud Nest Harbor',
    shortLabel: 'M1 · Harbor',
    archStyle: 'cloud_nest_harbor',
    position: [-62, 1.8, 52],
    perchOffset: [1.8, 0.12, 1.9],
    islandRadius: 10.4,
    coastShape: [
      [-0.98, -0.32], [-0.62, -0.92], [0.22, -0.98], [0.92, -0.54],
      [1.02, 0.25], [0.68, 0.88], [-0.15, 1.02], [-0.88, 0.65],
    ],
    landmarkType: 'video',
  },
  {
    moduleId: 'mod-m2',
    monthNumber: 2,
    quarter: 'Q1: Foundation',
    islandName: 'Cloud Data Plaza',
    shortLabel: 'M2 · Data Plaza',
    archStyle: 'cloud_data_plaza',
    position: [-34, 1.8, 66],
    perchOffset: [1.9, 0.12, 1.6],
    islandRadius: 9.8,
    coastShape: [
      [-0.95, -0.58], [-0.25, -0.98], [0.65, -0.88], [1.02, -0.18],
      [0.88, 0.68], [0.18, 0.98], [-0.68, 0.86], [-1.02, 0.15],
    ],
    landmarkType: 'quiz',
  },
  {
    moduleId: 'mod-m3',
    monthNumber: 3,
    quarter: 'Q1: Foundation',
    islandName: 'Botanical Canal Isle',
    shortLabel: 'M3 · Conservatory',
    archStyle: 'botanical_canal',
    position: [-10, 1.7, 46],
    perchOffset: [1.7, 0.12, 1.7],
    islandRadius: 9.2,
    coastShape: [
      [-1.04, -0.15], [-0.55, -0.86], [0.35, -0.96], [0.98, -0.35],
      [0.82, 0.52], [0.25, 0.96], [-0.52, 0.92], [-0.94, 0.48],
    ],
    landmarkType: 'reflection_log',
  },

  // ======================== Q2: ECO-DOME ISLES (South-East) ========================
  {
    moduleId: 'mod-m4',
    monthNumber: 4,
    quarter: 'Q2: Exploration',
    islandName: 'Acoustic Cove',
    shortLabel: 'M4 · Cove',
    archStyle: 'acoustic_cove',
    position: [22, 1.8, 60],
    perchOffset: [-1.8, 0.12, 1.8],
    islandRadius: 9.5,
    coastShape: [
      [-0.92, -0.52], [-0.12, -1.0], [0.76, -0.76], [1.04, 0.08],
      [0.72, 0.88], [-0.05, 0.62], [-0.62, 0.96], [-1.02, 0.28],
    ],
    landmarkType: 'video',
  },
  {
    moduleId: 'mod-m5',
    monthNumber: 5,
    quarter: 'Q2: Exploration',
    islandName: 'Bio-Dome Waterfall Isle',
    shortLabel: 'M5 · Bio-Domes',
    archStyle: 'biodome_waterfall',
    position: [56, 2.2, 42],
    perchOffset: [-2.0, 0.12, 1.9],
    islandRadius: 11.0,
    coastShape: [
      [-1.02, -0.22], [-0.68, -0.92], [0.18, -1.02], [0.94, -0.62],
      [1.04, 0.22], [0.64, 0.95], [-0.28, 1.0], [-0.94, 0.56],
    ],
    landmarkType: 'side_project',
  },
  {
    moduleId: 'mod-m6',
    monthNumber: 6,
    quarter: 'Q2: Exploration',
    islandName: 'Compass Atoll',
    shortLabel: 'M6 · Atoll',
    archStyle: 'compass_atoll',
    position: [68, 1.7, 8],
    perchOffset: [-1.7, 0.12, 1.7],
    islandRadius: 9.2,
    coastShape: [
      [-0.86, -0.68], [0.0, -1.04], [0.84, -0.68], [1.04, 0.05],
      [0.82, 0.72], [0.02, 1.02], [-0.82, 0.72], [-1.02, 0.0],
    ],
    landmarkType: 'reflection_log',
  },

  // ======================== Q3: WIND & BRIDGE BAY (North-East) ========================
  {
    moduleId: 'mod-m7',
    monthNumber: 7,
    quarter: 'Q3: Skill Building',
    islandName: 'Wind Telemetry Isle',
    shortLabel: 'M7 · Turbines',
    archStyle: 'wind_telemetry',
    position: [54, 2.0, -34],
    perchOffset: [-1.9, 0.12, 1.9],
    islandRadius: 10.6,
    coastShape: [
      [-1.05, -0.08], [-0.62, -0.88], [0.28, -1.02], [0.98, -0.45],
      [0.92, 0.48], [0.35, 0.98], [-0.52, 0.88], [-0.95, 0.52],
    ],
    landmarkType: 'video',
  },
  {
    moduleId: 'mod-m8',
    monthNumber: 8,
    quarter: 'Q3: Skill Building',
    islandName: 'Migration Bridge Hub',
    shortLabel: 'M8 · Bridge Hub',
    archStyle: 'migration_bridge',
    position: [16, 1.9, -18],
    perchOffset: [1.8, 0.12, 1.8],
    islandRadius: 9.6,
    coastShape: [
      [-0.98, -0.42], [-0.36, -0.96], [0.46, -0.94], [1.0, -0.32],
      [0.94, 0.48], [0.32, 0.96], [-0.46, 0.94], [-0.98, 0.36],
    ],
    landmarkType: 'quiz',
  },
  {
    moduleId: 'mod-m9',
    monthNumber: 9,
    quarter: 'Q3: Skill Building',
    islandName: 'Calm Glass Studio',
    shortLabel: 'M9 · Studio',
    archStyle: 'calm_studio',
    position: [24, 1.8, -58],
    perchOffset: [1.8, 0.12, 1.7],
    islandRadius: 9.6,
    coastShape: [
      [-0.92, -0.62], [0.08, -1.0], [0.88, -0.62], [1.02, 0.22],
      [0.62, 0.92], [-0.22, 0.98], [-0.88, 0.68], [-1.0, -0.05],
    ],
    landmarkType: 'side_project',
  },

  // ======================== Q4: VANGUARD METROPOLIS (North-West) ========================
  {
    moduleId: 'mod-m10',
    monthNumber: 10,
    quarter: 'Q4: Portfolio & Readiness',
    islandName: 'Horizon Sky-Spire',
    shortLabel: 'M10 · Sky-Spire',
    archStyle: 'horizon_spire',
    position: [-16, 2.0, -64],
    perchOffset: [1.9, 0.12, 1.9],
    islandRadius: 10.2,
    coastShape: [
      [-0.96, -0.45], [-0.28, -0.98], [0.58, -0.9], [1.02, -0.15],
      [0.84, 0.72], [0.08, 1.0], [-0.74, 0.82], [-1.02, 0.22],
    ],
    landmarkType: 'reflection_log',
  },
  {
    moduleId: 'mod-m11',
    monthNumber: 11,
    quarter: 'Q4: Portfolio & Readiness',
    islandName: 'Vanguard Metropolis',
    shortLabel: 'M11 · Metropolis',
    archStyle: 'vanguard_metropolis',
    position: [-56, 2.1, -44],
    perchOffset: [2.1, 0.12, 2.0],
    islandRadius: 11.2,
    coastShape: [
      [-1.02, -0.35], [-0.54, -0.96], [0.32, -1.0], [0.96, -0.52],
      [1.04, 0.3], [0.58, 0.94], [-0.24, 1.02], [-0.94, 0.62],
    ],
    landmarkType: 'side_project',
  },
  {
    moduleId: 'mod-m12',
    monthNumber: 12,
    quarter: 'Q4: Portfolio & Readiness',
    islandName: 'Summit Citadel',
    shortLabel: 'M12 · Citadel',
    archStyle: 'summit_citadel',
    position: [-64, 2.4, -4],
    perchOffset: [2.0, 0.12, 1.9],
    islandRadius: 10.8,
    coastShape: [
      [-0.94, -0.58], [-0.14, -1.04], [0.74, -0.78], [1.04, 0.0],
      [0.78, 0.82], [0.0, 1.04], [-0.78, 0.78], [-1.04, 0.02],
    ],
    landmarkType: 'quiz',
  },
];

export const SKY_BRIDGES: SkyBridgeSpan[] = [
  { id: 'br-m1-m2', fromModuleId: 'mod-m1', toModuleId: 'mod-m2', style: 'arch' },
  { id: 'br-m2-m3', fromModuleId: 'mod-m2', toModuleId: 'mod-m3', style: 'viaduct' },
  { id: 'br-m3-m4', fromModuleId: 'mod-m3', toModuleId: 'mod-m4', style: 'suspension' },
  { id: 'br-m4-m5', fromModuleId: 'mod-m4', toModuleId: 'mod-m5', style: 'arch' },
  { id: 'br-m5-m6', fromModuleId: 'mod-m5', toModuleId: 'mod-m6', style: 'viaduct' },
  { id: 'br-m7-m8', fromModuleId: 'mod-m7', toModuleId: 'mod-m8', style: 'suspension' },
  { id: 'br-m8-m9', fromModuleId: 'mod-m8', toModuleId: 'mod-m9', style: 'arch' },
  { id: 'br-m8-m10', fromModuleId: 'mod-m8', toModuleId: 'mod-m10', style: 'suspension' },
  { id: 'br-m10-m11', fromModuleId: 'mod-m10', toModuleId: 'mod-m11', style: 'viaduct' },
  { id: 'br-m11-m12', fromModuleId: 'mod-m11', toModuleId: 'mod-m12', style: 'suspension' },
];

export const SKY_ISLAND_MAP: Record<string, SkyIslandNode> = SKY_ISLANDS.reduce(
  (acc, node) => {
    acc[node.moduleId] = node;
    return acc;
  },
  {} as Record<string, SkyIslandNode>
);

export const SKY_DISTRICT_MAP: Record<QuarterId, SkyDistrictConfig> =
  SKY_DISTRICTS.reduce((acc, d) => {
    acc[d.id] = d;
    return acc;
  }, {} as Record<QuarterId, SkyDistrictConfig>);

export const SKY_WORLD_BOUNDS = {
  minX: -94,
  maxX: 94,
  minZ: -88,
  maxZ: 88,
  maxRadius: 92,
} as const;

/**
 * Projects 3D archipelago (x, z) coordinates to a normalized [0..100] SVG coordinate space
 * shared identically by both the 60fps Satellite Minimap and the 2D Coastal Archipelago Map.
 */
export function worldToMapCoords(x: number, z: number): { mx: number; my: number } {
  const nx =
    (x - SKY_WORLD_BOUNDS.minX) /
    (SKY_WORLD_BOUNDS.maxX - SKY_WORLD_BOUNDS.minX);
  const nz =
    (z - SKY_WORLD_BOUNDS.minZ) /
    (SKY_WORLD_BOUNDS.maxZ - SKY_WORLD_BOUNDS.minZ);
  return {
    mx: Math.max(4, Math.min(96, nx * 100)),
    my: Math.max(5, Math.min(95, nz * 100)),
  };
}

/**
 * Converts an island's `coastShape` into an SVG polygon points string in [0..100] map space.
 */
export function getIslandMapPolygon(island: SkyIslandNode): string {
  const spanX = SKY_WORLD_BOUNDS.maxX - SKY_WORLD_BOUNDS.minX;
  const spanZ = SKY_WORLD_BOUNDS.maxZ - SKY_WORLD_BOUNDS.minZ;
  return island.coastShape
    .map(([dx, dz]) => {
      const wx = island.position[0] + dx * island.islandRadius;
      const wz = island.position[2] + dz * island.islandRadius;
      const mx = ((wx - SKY_WORLD_BOUNDS.minX) / spanX) * 100;
      const my = ((wz - SKY_WORLD_BOUNDS.minZ) / spanZ) * 100;
      return `${mx.toFixed(1)},${my.toFixed(1)}`;
    })
    .join(' ');
}
