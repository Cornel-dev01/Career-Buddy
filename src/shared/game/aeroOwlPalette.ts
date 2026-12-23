import type {
  AeroOwlAppearance,
  AeroOwlColorPresetId,
  HeroAvatarEmblemId,
  HeroPlaystyleId,
} from '../types/ecr';

export interface ResolvedAeroOwlColors {
  body: string;
  wingtips: string;
  accent: string;
  coreGlow: string;
  trailPrimary: string;
  trailSecondary: string;
  isThemeSynced: boolean;
}

export interface AeroOwlColorPreset {
  id: AeroOwlColorPresetId;
  name: string;
  tagline: string;
  colors: {
    body: string;
    wingtips: string;
    accent: string;
    coreGlow: string;
    trailPrimary: string;
    trailSecondary: string;
  };
}

export const DEFAULT_AERO_OWL_APPEARANCE: AeroOwlAppearance = {
  presetId: 'theme',
};

export const AERO_OWL_PRESETS: AeroOwlColorPreset[] = [
  {
    id: 'theme',
    name: 'Match App Theme',
    tagline: 'Syncs live with your site colors',
    colors: {
      body: '#1d4ed8',
      wingtips: '#22d3ee',
      accent: '#fbbf24',
      coreGlow: '#38bdf8',
      trailPrimary: '#38bdf8',
      trailSecondary: '#fbbf24',
    },
  },
  {
    id: 'azure_sky',
    name: 'Azure Sky',
    tagline: 'Classic cobalt, cyan & gold',
    colors: {
      body: '#1d4ed8',
      wingtips: '#22d3ee',
      accent: '#fbbf24',
      coreGlow: '#38bdf8',
      trailPrimary: '#38bdf8',
      trailSecondary: '#fbbf24',
    },
  },
  {
    id: 'emerald_wind',
    name: 'Emerald Wind',
    tagline: 'Forest green, mint & sunbeam',
    colors: {
      body: '#047857',
      wingtips: '#34d399',
      accent: '#fde047',
      coreGlow: '#6ee7b7',
      trailPrimary: '#34d399',
      trailSecondary: '#fde047',
    },
  },
  {
    id: 'solar_flare',
    name: 'Solar Flare',
    tagline: 'Crimson, tangerine & gold',
    colors: {
      body: '#b91c1c',
      wingtips: '#fb923c',
      accent: '#fde047',
      coreGlow: '#fdba74',
      trailPrimary: '#fb923c',
      trailSecondary: '#fde047',
    },
  },
  {
    id: 'nebula_glow',
    name: 'Nebula Glow',
    tagline: 'Violet, electric pink & starlight',
    colors: {
      body: '#6d28d9',
      wingtips: '#e879f9',
      accent: '#38bdf8',
      coreGlow: '#c084fc',
      trailPrimary: '#c084fc',
      trailSecondary: '#38bdf8',
    },
  },
  {
    id: 'arctic_frost',
    name: 'Arctic Frost',
    tagline: 'Deep sapphire, ice & silver',
    colors: {
      body: '#0369a1',
      wingtips: '#7dd3fc',
      accent: '#e2e8f0',
      coreGlow: '#bae6fd',
      trailPrimary: '#7dd3fc',
      trailSecondary: '#f8fafc',
    },
  },
  {
    id: 'sunset_drift',
    name: 'Sunset Drift',
    tagline: 'Berry rose, peach & amber',
    colors: {
      body: '#be185d',
      wingtips: '#fb7185',
      accent: '#fcd34d',
      coreGlow: '#fda4af',
      trailPrimary: '#fb7185',
      trailSecondary: '#fcd34d',
    },
  },
  {
    id: 'midnight_plum',
    name: 'Spooky Plum',
    tagline: 'Plum, pumpkin & moon glow',
    colors: {
      body: '#4c1d95',
      wingtips: '#f97316',
      accent: '#fde68a',
      coreGlow: '#a855f7',
      trailPrimary: '#f97316',
      trailSecondary: '#a855f7',
    },
  },
];

export const HERO_PLAYSTYLES: {
  id: HeroPlaystyleId;
  label: string;
  tagline: string;
  accent: string;
}[] = [
  {
    id: 'builder',
    label: 'Builder',
    tagline: 'Loves making & fixing things',
    accent: '#0ea5e9',
  },
  {
    id: 'explorer',
    label: 'Explorer',
    tagline: 'Curious about new worlds & paths',
    accent: '#10b981',
  },
  {
    id: 'creator',
    label: 'Creator',
    tagline: 'Imagines art, stories & designs',
    accent: '#a855f7',
  },
  {
    id: 'helper',
    label: 'Helper',
    tagline: 'Cares about people & teamwork',
    accent: '#f59e0b',
  },
];

export const HERO_AVATAR_EMBLEMS: {
  id: HeroAvatarEmblemId;
  label: string;
  accent: string;
}[] = [
  { id: 'owl_crest', label: 'Owl Crest', accent: '#14b8a6' },
  { id: 'compass_star', label: 'Compass Star', accent: '#0ea5e9' },
  { id: 'circuit_spark', label: 'Circuit Spark', accent: '#22d3ee' },
  { id: 'palette_prism', label: 'Palette Prism', accent: '#ec4899' },
  { id: 'bio_leaf', label: 'Bio Leaf', accent: '#10b981' },
  { id: 'rocket_wing', label: 'Rocket Wing', accent: '#f59e0b' },
];

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function sanitizeHex(value: string | undefined, fallback: string): string {
  if (typeof value === 'string' && HEX_COLOR_RE.test(value.trim())) {
    return value.trim().toLowerCase();
  }
  return fallback.toLowerCase();
}

export function resolveAeroOwlColors(
  appearance: AeroOwlAppearance | undefined,
  themePalette?: { primaryHex?: string; accentHex?: string; isHalloween?: boolean }
): ResolvedAeroOwlColors {
  const presetId: AeroOwlColorPresetId = appearance?.presetId ?? 'theme';
  const preset =
    AERO_OWL_PRESETS.find((p) => p.id === presetId) ?? AERO_OWL_PRESETS[0];

  const isTheme = preset.id === 'theme';
  const baseBody = isTheme
    ? sanitizeHex(themePalette?.primaryHex, preset.colors.body)
    : preset.colors.body;
  const baseWingtips = isTheme
    ? sanitizeHex(themePalette?.accentHex, preset.colors.wingtips)
    : preset.colors.wingtips;
  const baseAccent = isTheme
    ? themePalette?.isHalloween
      ? '#fde047'
      : '#fbbf24'
    : preset.colors.accent;
  const baseCoreGlow = isTheme
    ? sanitizeHex(themePalette?.accentHex, preset.colors.coreGlow)
    : preset.colors.coreGlow;
  const baseTrailPrimary = isTheme
    ? sanitizeHex(themePalette?.accentHex, preset.colors.trailPrimary)
    : preset.colors.trailPrimary;
  const baseTrailSecondary = isTheme
    ? '#fbbf24'
    : preset.colors.trailSecondary;

  const custom = appearance?.customColors;

  return {
    body: sanitizeHex(custom?.body, baseBody),
    wingtips: sanitizeHex(custom?.wingtips, baseWingtips),
    accent: sanitizeHex(custom?.accent, baseAccent),
    coreGlow: sanitizeHex(custom?.coreGlow, baseCoreGlow),
    trailPrimary: sanitizeHex(custom?.trailPrimary, baseTrailPrimary),
    trailSecondary: sanitizeHex(custom?.trailSecondary, baseTrailSecondary),
    isThemeSynced: isTheme && !custom?.body && !custom?.wingtips && !custom?.accent && !custom?.coreGlow && !custom?.trailPrimary && !custom?.trailSecondary,
  };
}

export function getAeroOwlPaletteKey(colors: ResolvedAeroOwlColors, naturalMode?: boolean): string {
  return `${naturalMode ? 'nat' : 'col'}|${colors.body}|${colors.wingtips}|${colors.accent}|${colors.coreGlow}|${colors.trailPrimary}|${colors.trailSecondary}`;
}

export function normalizeAeroOwlAppearance(
  raw?: Partial<AeroOwlAppearance> | null
): AeroOwlAppearance {
  const validPreset = AERO_OWL_PRESETS.some((p) => p.id === raw?.presetId)
    ? (raw!.presetId as AeroOwlColorPresetId)
    : 'theme';
  const c = raw?.customColors;
  const customColors =
    c && typeof c === 'object'
      ? {
          ...(c.body && HEX_COLOR_RE.test(c.body.trim()) ? { body: c.body.trim().toLowerCase() } : {}),
          ...(c.wingtips && HEX_COLOR_RE.test(c.wingtips.trim()) ? { wingtips: c.wingtips.trim().toLowerCase() } : {}),
          ...(c.accent && HEX_COLOR_RE.test(c.accent.trim()) ? { accent: c.accent.trim().toLowerCase() } : {}),
          ...(c.coreGlow && HEX_COLOR_RE.test(c.coreGlow.trim()) ? { coreGlow: c.coreGlow.trim().toLowerCase() } : {}),
          ...(c.trailPrimary && HEX_COLOR_RE.test(c.trailPrimary.trim()) ? { trailPrimary: c.trailPrimary.trim().toLowerCase() } : {}),
          ...(c.trailSecondary && HEX_COLOR_RE.test(c.trailSecondary.trim()) ? { trailSecondary: c.trailSecondary.trim().toLowerCase() } : {}),
        }
      : undefined;
  return {
    presetId: validPreset,
    ...(customColors && Object.keys(customColors).length > 0 ? { customColors } : {}),
    ...(raw?.naturalMode ? { naturalMode: true } : {}),
  };
}
