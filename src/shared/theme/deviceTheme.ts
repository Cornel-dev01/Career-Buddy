import type { ColorThemeId } from './themes';

const PREVIEW_SESSION_KEY = 'cb-pwa-preview-mode';
const SOURCE_SESSION_KEY = 'cb-pwa-source-session';

export interface DeviceThemeResolution {
  colorTheme: ColorThemeId;
  lastLightTheme: ColorThemeId;
  isDarkDevice: boolean;
  isMobileOrPwa: boolean;
  deviceSummary: string;
}

/** True when the user's device OS is currently set to Dark Mode. */
export function detectDevicePrefersDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

/**
 * True when opened on a mobile/touch device, narrow viewport (< 1024px),
 * installed standalone PWA, or active PWA preview session.
 */
export function detectIsMobileOrPwaDevice(isPwaModeOverride?: boolean): boolean {
  if (typeof isPwaModeOverride === 'boolean' && isPwaModeOverride) {
    return true;
  }
  if (typeof window === 'undefined') {
    return false;
  }

  const nav = window.navigator as Navigator & { standalone?: boolean };
  if (nav.standalone === true) return true;

  if (typeof window.matchMedia === 'function') {
    if (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches ||
      window.matchMedia('(display-mode: minimal-ui)').matches ||
      window.matchMedia('(pointer: coarse)').matches
    ) {
      return true;
    }
  }

  try {
    const params = new URLSearchParams(window.location.search);
    const pwaParam = params.get('pwa');
    if (
      params.get('source') === 'pwa' ||
      pwaParam === '1' ||
      pwaParam === 'true'
    ) {
      return true;
    }
    if (
      pwaParam !== '0' &&
      pwaParam !== 'false' &&
      (window.sessionStorage.getItem(SOURCE_SESSION_KEY) === '1' ||
        window.sessionStorage.getItem(PREVIEW_SESSION_KEY) === '1')
    ) {
      return true;
    }
  } catch {
    // Ignore restricted URL / storage edge cases
  }

  return window.innerWidth < 1024;
}

/**
 * Resolves Career Buddy's automatic default theme from the device:
 * - Device OS Dark Mode -> 'dark'
 * - Device OS Light Mode + Mobile/PWA -> 'liquid-glass' (Transparent)
 * - Device OS Light Mode + Desktop -> 'ocean'
 */
export function resolveDeviceDefaultTheme(options?: {
  isPwaMode?: boolean;
}): DeviceThemeResolution {
  const isDarkDevice = detectDevicePrefersDark();
  const isMobileOrPwa = detectIsMobileOrPwaDevice(options?.isPwaMode);
  const lastLightTheme: ColorThemeId = isMobileOrPwa ? 'liquid-glass' : 'ocean';
  const colorTheme: ColorThemeId = isDarkDevice ? 'dark' : lastLightTheme;

  const deviceSummary = isDarkDevice
    ? 'Dark Mode → Dark'
    : isMobileOrPwa
    ? 'Light Mobile → Transparent'
    : 'Light Desktop → Ocean';

  return {
    colorTheme,
    lastLightTheme,
    isDarkDevice,
    isMobileOrPwa,
    deviceSummary,
  };
}
