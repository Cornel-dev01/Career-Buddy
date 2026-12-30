export type ColorThemeId =
  | 'liquid-glass'
  | 'classic'
  | 'rose'
  | 'forest'
  | 'sunset'
  | 'aurora'
  | 'ocean'
  | 'halloween'
  | 'dark';

export interface ColorThemeTokens {
  bg: string;
  surface: string;
  surfaceAlt: string;
  surfaceMuted: string;
  border: string;
  text: string;
  textMuted: string;
  primary: string;
  primaryHover: string;
  primarySoft: string;
  primaryText: string;
  accent: string;
  accentSoft: string;
  hudGlow1: string;
  hudGlow2: string;
  hudGridLine: string;
  /** Mapped Tailwind teal-* scale so existing components adopt the theme */
  tealScale: {
    50: string;
    100: string;
    200: string;
    300: string;
    400: string;
    500: string;
    600: string;
    700: string;
    800: string;
    900: string;
    950: string;
  };
  /** Mapped Tailwind cyan-* scale for secondary accents */
  cyanScale: {
    300: string;
    400: string;
    500: string;
    600: string;
    700: string;
  };
}

export interface ColorThemeDefinition {
  id: ColorThemeId;
  name: string;
  tagline: string;
  isDark: boolean;
  badge?: string;
  swatches: [string, string];
  tokens: ColorThemeTokens;
}

export const COLOR_THEMES: ColorThemeDefinition[] = [
  {
    id: 'liquid-glass',
    name: 'Transparent',
    tagline: 'Soft frosted translucent style',
    isDark: false,
    swatches: ['#0066D6', '#7DD3FC'],
    tokens: {
      bg: '#EAF2FF',
      surface: '#F7FBFF',
      surfaceAlt: '#EBF4FF',
      surfaceMuted: '#DCEBFE',
      border: '#BDD7FA',
      text: '#0B1B34',
      textMuted: '#425B80',
      primary: '#0066D6',
      primaryHover: '#0052B4',
      primarySoft: '#DCEEFF',
      primaryText: '#004B9E',
      accent: '#0A84FF',
      accentSoft: '#DDF2FF',
      hudGlow1: 'rgba(10, 132, 255, 0.14)',
      hudGlow2: 'rgba(56, 189, 248, 0.16)',
      hudGridLine: 'rgba(0, 102, 214, 0.05)',
      tealScale: {
        50: '#F0F7FF',
        100: '#E0F0FF',
        200: '#BFE0FF',
        300: '#8CC9FF',
        400: '#56AEFF',
        500: '#38A0FF',
        600: '#0066D6',
        700: '#0052B4',
        800: '#00408F',
        900: '#06316B',
        950: '#071D42',
      },
      cyanScale: {
        300: '#7DD3FC',
        400: '#38BDF8',
        500: '#38BDF8',
        600: '#0284C7',
        700: '#0369A1',
      },
    },
  },
  {
    id: 'classic',
    name: 'Classic',
    tagline: 'Champagne & bronze',
    isDark: false,
    swatches: ['#8A6542', '#E4B8A8'],
    tokens: {
      bg: '#FBF7F0',
      surface: '#FFFDF9',
      surfaceAlt: '#F6EFE4',
      surfaceMuted: '#EFE5D6',
      border: '#E2D4C0',
      text: '#382B1E',
      textMuted: '#73614E',
      primary: '#8A6542',
      primaryHover: '#705032',
      primarySoft: '#F3E8D8',
      primaryText: '#5C4026',
      accent: '#C97B63',
      accentSoft: '#FAEAE4',
      hudGlow1: 'rgba(138, 101, 66, 0.10)',
      hudGlow2: 'rgba(201, 123, 99, 0.12)',
      hudGridLine: 'rgba(138, 101, 66, 0.06)',
      tealScale: {
        50: '#FAF5EE',
        100: '#F3E8D8',
        200: '#E5D0B5',
        300: '#D2B189',
        400: '#B88D5E',
        500: '#9E7348',
        600: '#8A6542',
        700: '#705032',
        800: '#5A3F27',
        900: '#46311E',
        950: '#2E1E12',
      },
      cyanScale: {
        300: '#E4B8A8',
        400: '#D49883',
        500: '#C97B63',
        600: '#A95E47',
        700: '#874835',
      },
    },
  },
  {
    id: 'rose',
    name: 'Rose',
    tagline: 'Soft pink & berry',
    isDark: false,
    swatches: ['#B8336A', '#F2A7C6'],
    tokens: {
      bg: '#FDF6F9',
      surface: '#FFFFFF',
      surfaceAlt: '#FAECF2',
      surfaceMuted: '#F5DCE6',
      border: '#ECC8D7',
      text: '#3B1929',
      textMuted: '#7D4E63',
      primary: '#B8336A',
      primaryHover: '#9A2555',
      primarySoft: '#FCE7F0',
      primaryText: '#831843',
      accent: '#EC4899',
      accentSoft: '#FCE7F3',
      hudGlow1: 'rgba(184, 51, 106, 0.10)',
      hudGlow2: 'rgba(236, 72, 153, 0.11)',
      hudGridLine: 'rgba(184, 51, 106, 0.05)',
      tealScale: {
        50: '#FDF2F8',
        100: '#FCE7F3',
        200: '#FBCFE8',
        300: '#F9A8D4',
        400: '#F472B6',
        500: '#DB2777',
        600: '#B8336A',
        700: '#9D174D',
        800: '#831843',
        900: '#6B1337',
        950: '#4A0923',
      },
      cyanScale: {
        300: '#F9A8D4',
        400: '#F472B6',
        500: '#EC4899',
        600: '#DB2777',
        700: '#BE185D',
      },
    },
  },
  {
    id: 'forest',
    name: 'Forest',
    tagline: 'Deep green & moss',
    isDark: false,
    swatches: ['#146C43', '#8ED1A8'],
    tokens: {
      bg: '#F4F9F5',
      surface: '#FFFFFF',
      surfaceAlt: '#EBF3ED',
      surfaceMuted: '#DCEAE0',
      border: '#C5DEC9',
      text: '#142B1D',
      textMuted: '#4A6B56',
      primary: '#146C43',
      primaryHover: '#0F5434',
      primarySoft: '#DCFCE7',
      primaryText: '#14532D',
      accent: '#10B981',
      accentSoft: '#D1FAE5',
      hudGlow1: 'rgba(20, 108, 67, 0.11)',
      hudGlow2: 'rgba(16, 185, 129, 0.10)',
      hudGridLine: 'rgba(20, 108, 67, 0.05)',
      tealScale: {
        50: '#F0FDF4',
        100: '#DCFCE7',
        200: '#BBF7D0',
        300: '#86EFAC',
        400: '#4ADE80',
        500: '#22C55E',
        600: '#146C43',
        700: '#15803D',
        800: '#166534',
        900: '#14532D',
        950: '#052E16',
      },
      cyanScale: {
        300: '#6EE7B7',
        400: '#34D399',
        500: '#10B981',
        600: '#059669',
        700: '#047857',
      },
    },
  },
  {
    id: 'sunset',
    name: 'Sunset',
    tagline: 'Warm amber & coral',
    isDark: false,
    swatches: ['#C8511B', '#F2AD94'],
    tokens: {
      bg: '#FFF8F3',
      surface: '#FFFFFF',
      surfaceAlt: '#FDF0E7',
      surfaceMuted: '#F9E2D2',
      border: '#F0CEB8',
      text: '#3B1E10',
      textMuted: '#7C5440',
      primary: '#C8511B',
      primaryHover: '#A64012',
      primarySoft: '#FFEDD5',
      primaryText: '#9A3412',
      accent: '#F97316',
      accentSoft: '#FFEDD5',
      hudGlow1: 'rgba(200, 81, 27, 0.10)',
      hudGlow2: 'rgba(249, 115, 22, 0.11)',
      hudGridLine: 'rgba(200, 81, 27, 0.05)',
      tealScale: {
        50: '#FFF7ED',
        100: '#FFEDD5',
        200: '#FED7AA',
        300: '#FDBA74',
        400: '#FB923C',
        500: '#F97316',
        600: '#C8511B',
        700: '#C2410C',
        800: '#9A3412',
        900: '#7C2D12',
        950: '#431407',
      },
      cyanScale: {
        300: '#FDBA74',
        400: '#FB923C',
        500: '#F97316',
        600: '#EA580C',
        700: '#C2410C',
      },
    },
  },
  {
    id: 'aurora',
    name: 'Aurora',
    tagline: 'Violet & mint',
    isDark: false,
    swatches: ['#6D43B8', '#9AE2CE'],
    tokens: {
      bg: '#F7F5FC',
      surface: '#FFFFFF',
      surfaceAlt: '#EFEBF9',
      surfaceMuted: '#E5DFF5',
      border: '#D5CBEA',
      text: '#24193D',
      textMuted: '#5D4E7D',
      primary: '#6D43B8',
      primaryHover: '#58329B',
      primarySoft: '#EDE9FE',
      primaryText: '#5B21B6',
      accent: '#2DD4BF',
      accentSoft: '#CCFBF1',
      hudGlow1: 'rgba(109, 67, 184, 0.11)',
      hudGlow2: 'rgba(45, 212, 191, 0.12)',
      hudGridLine: 'rgba(109, 67, 184, 0.05)',
      tealScale: {
        50: '#F5F3FF',
        100: '#EDE9FE',
        200: '#DDD6FE',
        300: '#C4B5FD',
        400: '#A78BFA',
        500: '#8B5CF6',
        600: '#6D43B8',
        700: '#6D28D9',
        800: '#5B21B6',
        900: '#4C1D95',
        950: '#2E1065',
      },
      cyanScale: {
        300: '#5EEAD4',
        400: '#2DD4BF',
        500: '#14B8A6',
        600: '#0D9488',
        700: '#0F766E',
      },
    },
  },
  {
    id: 'ocean',
    name: 'Ocean',
    tagline: 'Deep teal & sky',
    isDark: false,
    swatches: ['#0F766E', '#7DD3FC'],
    tokens: {
      bg: '#F6F8FB',
      surface: '#FFFFFF',
      surfaceAlt: '#F8FAFC',
      surfaceMuted: '#F1F5F9',
      border: '#E2E8F0',
      text: '#0F172A',
      textMuted: '#475569',
      primary: '#0D9488',
      primaryHover: '#0F766E',
      primarySoft: '#CCFBF1',
      primaryText: '#115E59',
      accent: '#06B6D4',
      accentSoft: '#CFFAFE',
      hudGlow1: 'rgba(20, 184, 166, 0.12)',
      hudGlow2: 'rgba(14, 165, 233, 0.12)',
      hudGridLine: 'rgba(148, 163, 184, 0.06)',
      tealScale: {
        50: '#F0FDFA',
        100: '#CCFBF1',
        200: '#99F6E4',
        300: '#5EEAD4',
        400: '#2DD4BF',
        500: '#14B8A6',
        600: '#0D9488',
        700: '#0F766E',
        800: '#115E59',
        900: '#134E4A',
        950: '#042F2E',
      },
      cyanScale: {
        300: '#67E8F9',
        400: '#22D3EE',
        500: '#06B6D4',
        600: '#0891B2',
        700: '#0E7490',
      },
    },
  },
  {
    id: 'halloween',
    name: 'Halloween',
    tagline: 'Spooky pumpkin & plum',
    isDark: true,
    swatches: ['#F97316', '#9333EA'],
    tokens: {
      bg: '#120D1D',
      surface: '#1C142B',
      surfaceAlt: '#171024',
      surfaceMuted: '#261C3A',
      border: '#3B2B57',
      text: '#FAF5FF',
      textMuted: '#D0C2E8',
      primary: '#F97316',
      primaryHover: '#EA580C',
      primarySoft: 'rgba(249, 115, 22, 0.18)',
      primaryText: '#FDBA74',
      accent: '#A855F7',
      accentSoft: 'rgba(168, 85, 247, 0.18)',
      hudGlow1: 'rgba(249, 115, 22, 0.16)',
      hudGlow2: 'rgba(168, 85, 247, 0.18)',
      hudGridLine: 'rgba(168, 85, 247, 0.08)',
      tealScale: {
        50: '#261812',
        100: '#3D2212',
        200: '#5A3114',
        300: '#FDBA74',
        400: '#FB923C',
        500: '#F97316',
        600: '#EA580C',
        700: '#C2410C',
        800: '#9A3412',
        900: '#7C2D12',
        950: '#431407',
      },
      cyanScale: {
        300: '#D8B4FE',
        400: '#C084FC',
        500: '#A855F7',
        600: '#9333EA',
        700: '#7E22CE',
      },
    },
  },
  {
    id: 'dark',
    name: 'Dark',
    tagline: 'Midnight blue & neon cyan',
    isDark: true,
    swatches: ['#0B1324', '#00D1FF'],
    tokens: {
      bg: '#090F1D',
      surface: '#111A2E',
      surfaceAlt: '#0D1526',
      surfaceMuted: '#1B2742',
      border: '#243452',
      text: '#F1F5F9',
      textMuted: '#A8B8CE',
      primary: '#14B8A6',
      primaryHover: '#0D9488',
      primarySoft: 'rgba(20, 184, 166, 0.18)',
      primaryText: '#5EEAD4',
      accent: '#22D3EE',
      accentSoft: 'rgba(34, 211, 238, 0.18)',
      hudGlow1: 'rgba(20, 184, 166, 0.15)',
      hudGlow2: 'rgba(34, 211, 238, 0.14)',
      hudGridLine: 'rgba(148, 163, 184, 0.06)',
      tealScale: {
        50: '#0E2427',
        100: '#133538',
        200: '#164E52',
        300: '#5EEAD4',
        400: '#2DD4BF',
        500: '#14B8A6',
        600: '#0D9488',
        700: '#0F766E',
        800: '#115E59',
        900: '#134E4A',
        950: '#042F2E',
      },
      cyanScale: {
        300: '#67E8F9',
        400: '#22D3EE',
        500: '#06B6D4',
        600: '#0891B2',
        700: '#0E7490',
      },
    },
  },
];

export const COLOR_THEME_MAP: Record<ColorThemeId, ColorThemeDefinition> =
  COLOR_THEMES.reduce(
    (acc, theme) => {
      acc[theme.id] = theme;
      return acc;
    },
    {} as Record<ColorThemeId, ColorThemeDefinition>
  );

export function getColorTheme(id?: string): ColorThemeDefinition {
  if (id && id in COLOR_THEME_MAP) {
    return COLOR_THEME_MAP[id as ColorThemeId];
  }
  return COLOR_THEME_MAP.ocean;
}
