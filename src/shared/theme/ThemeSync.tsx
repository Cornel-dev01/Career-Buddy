import { useEffect, useLayoutEffect } from 'react';
import { useMockStore } from '../store/mockStore';
import { getColorTheme } from './themes';

/**
 * Synchronizes the active color theme from Zustand to `<html>` (`data-theme`, `.dark` class,
 * and CSS custom properties) and listens for live OS Dark/Light changes when following device theme.
 */
export const ThemeSync: React.FC = () => {
  const colorTheme = useMockStore((s) => s.appearance?.colorTheme ?? 'ocean');
  const glassTransparency = useMockStore(
    (s) => s.appearance?.glassTransparency ?? 50
  );
  const glassOnAllThemes = useMockStore(
    (s) => s.appearance?.glassOnAllThemes ?? true
  );
  const glassStyle = useMockStore((s) => s.appearance?.glassStyle ?? 'frosted');
  const glassAmbientGlow = useMockStore(
    (s) => s.appearance?.glassAmbientGlow ?? true
  );
  const followDeviceTheme = useMockStore(
    (s) =>
      s.appearance?.followDeviceTheme !== false &&
      !s.appearance?.hasCustomThemeChoice
  );
  const syncDeviceDefaultTheme = useMockStore((s) => s.syncDeviceDefaultTheme);

  // Live-sync with OS Dark/Light preference and viewport switches while Match Device Theme is ON
  useEffect(() => {
    if (!followDeviceTheme || typeof window === 'undefined') return;

    const handleDeviceChange = () => {
      const isPwa = document.documentElement.dataset.pwa === 'true';
      syncDeviceDefaultTheme(isPwa);
    };

    handleDeviceChange();

    const colorSchemeMq =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;

    if (colorSchemeMq) {
      if (typeof colorSchemeMq.addEventListener === 'function') {
        colorSchemeMq.addEventListener('change', handleDeviceChange);
      } else if (typeof colorSchemeMq.addListener === 'function') {
        colorSchemeMq.addListener(handleDeviceChange);
      }
    }

    window.addEventListener('resize', handleDeviceChange);

    return () => {
      if (colorSchemeMq) {
        if (typeof colorSchemeMq.removeEventListener === 'function') {
          colorSchemeMq.removeEventListener('change', handleDeviceChange);
        } else if (typeof colorSchemeMq.removeListener === 'function') {
          colorSchemeMq.removeListener(handleDeviceChange);
        }
      }
      window.removeEventListener('resize', handleDeviceChange);
    };
  }, [followDeviceTheme, syncDeviceDefaultTheme]);

  useLayoutEffect(() => {
    const theme = getColorTheme(colorTheme);
    const root = document.documentElement;
    const { tokens } = theme;
    const clampedGlass = Math.max(0, Math.min(100, glassTransparency));
    const t = clampedGlass / 100;
    const isGlassActive = theme.id === 'liquid-glass' || glassOnAllThemes;

    root.dataset.theme = theme.id;
    root.classList.toggle('dark', theme.isDark);
    root.style.colorScheme = theme.isDark ? 'dark' : 'light';

    if (isGlassActive) {
      root.dataset.glass = 'true';
    } else {
      delete root.dataset.glass;
    }
    root.dataset.glassStyle = glassStyle;
    root.dataset.glassGlow = glassAmbientGlow ? 'true' : 'false';

    // Style-specific finish offsets (Frosted = balanced, Crystal = crisper/sheerer, Soft Matte = calmer/denser)
    const opacityOffset =
      glassStyle === 'crystal' ? -0.06 : glassStyle === 'matte' ? 0.08 : 0;
    const blurBase =
      glassStyle === 'crystal' ? 8 : glassStyle === 'matte' ? 10 : 6;
    const blurSpan =
      glassStyle === 'crystal' ? 18 : glassStyle === 'matte' ? 12 : 16;
    const saturation =
      glassStyle === 'crystal' ? '205%' : glassStyle === 'matte' ? '122%' : '165%';
    const clampAlpha = (v: number) => Math.max(0.24, Math.min(0.98, v));
    const clampPct = (v: number) => Math.max(36, Math.min(97, Math.round(v)));

    // Live Glass Transparency CSS variables (0 = solid/less glassy, 50 = balanced frosted, 100 = ultra glassy)
    root.style.setProperty('--cb-glass-level', String(clampedGlass));
    root.style.setProperty(
      '--cb-glass-alpha-top',
      clampAlpha(0.96 - t * 0.5 + opacityOffset).toFixed(3)
    );
    root.style.setProperty(
      '--cb-glass-alpha-bottom',
      clampAlpha(0.92 - t * 0.6 + opacityOffset).toFixed(3)
    );
    root.style.setProperty(
      '--cb-glass-alpha-mobile-top',
      clampAlpha(0.97 - t * 0.42 + opacityOffset).toFixed(3)
    );
    root.style.setProperty(
      '--cb-glass-alpha-mobile-bottom',
      clampAlpha(0.94 - t * 0.5 + opacityOffset).toFixed(3)
    );
    root.style.setProperty(
      '--cb-glass-inner-top',
      clampAlpha(0.9 - t * 0.48 + opacityOffset).toFixed(3)
    );
    root.style.setProperty(
      '--cb-glass-inner-bottom',
      clampAlpha(0.84 - t * 0.52 + opacityOffset).toFixed(3)
    );
    root.style.setProperty(
      '--cb-glass-chrome-top',
      clampAlpha(0.98 - t * 0.24 + opacityOffset * 0.5).toFixed(3)
    );
    root.style.setProperty(
      '--cb-glass-chrome-bottom',
      clampAlpha(0.95 - t * 0.3 + opacityOffset * 0.5).toFixed(3)
    );
    root.style.setProperty(
      '--cb-glass-blur',
      `${Math.round(blurBase + t * blurSpan)}px`
    );
    root.style.setProperty(
      '--cb-glass-chrome-blur',
      `${Math.round(blurBase + 4 + t * (blurSpan + 4))}px`
    );
    root.style.setProperty('--cb-glass-sat', saturation);
    root.style.setProperty(
      '--cb-glass-input-alpha',
      clampAlpha(0.96 - t * 0.32 + opacityOffset * 0.4).toFixed(3)
    );

    // Universal theme surface percentages (for Sunset, Rose, Forest, Classic, Aurora, Ocean, Dark, Halloween)
    const stylePctOffset =
      glassStyle === 'crystal' ? -7 : glassStyle === 'matte' ? 8 : 0;
    root.style.setProperty(
      '--cb-glass-surface-pct',
      `${clampPct(95 - t * 44 + stylePctOffset)}%`
    );
    root.style.setProperty(
      '--cb-glass-alt-pct',
      `${clampPct(89 - t * 44 + stylePctOffset)}%`
    );
    root.style.setProperty(
      '--cb-glass-chrome-pct',
      `${clampPct(97 - t * 24 + stylePctOffset * 0.5)}%`
    );
    root.style.setProperty(
      '--cb-glass-input-pct',
      `${clampPct(96 - t * 26 + stylePctOffset * 0.4)}%`
    );

    // Semantic Career Buddy variables
    root.style.setProperty('--cb-bg', tokens.bg);
    root.style.setProperty('--cb-surface', tokens.surface);
    root.style.setProperty('--cb-surface-alt', tokens.surfaceAlt);
    root.style.setProperty('--cb-surface-muted', tokens.surfaceMuted);
    root.style.setProperty('--cb-border', tokens.border);
    root.style.setProperty('--cb-text', tokens.text);
    root.style.setProperty('--cb-text-muted', tokens.textMuted);
    root.style.setProperty('--cb-primary', tokens.primary);
    root.style.setProperty('--cb-primary-hover', tokens.primaryHover);
    root.style.setProperty('--cb-primary-soft', tokens.primarySoft);
    root.style.setProperty('--cb-primary-text', tokens.primaryText);
    root.style.setProperty('--cb-accent', tokens.accent);
    root.style.setProperty('--cb-accent-soft', tokens.accentSoft);
    root.style.setProperty('--cb-hud-glow-1', tokens.hudGlow1);
    root.style.setProperty('--cb-hud-glow-2', tokens.hudGlow2);
    root.style.setProperty('--cb-hud-grid-line', tokens.hudGridLine);

    // Remap Tailwind v4 teal-* & cyan-* palette tokens to the active theme
    const tealEntries = Object.entries(tokens.tealScale) as [string, string][];
    for (const [shade, hex] of tealEntries) {
      root.style.setProperty(`--color-teal-${shade}`, hex);
    }

    const cyanEntries = Object.entries(tokens.cyanScale) as [string, string][];
    for (const [shade, hex] of cyanEntries) {
      root.style.setProperty(`--color-cyan-${shade}`, hex);
    }

    // Keep Android/iOS browser chrome & PWA status bar color synchronized
    let themeColorMeta = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]'
    );
    if (!themeColorMeta) {
      themeColorMeta = document.createElement('meta');
      themeColorMeta.name = 'theme-color';
      document.head.appendChild(themeColorMeta);
    }
    themeColorMeta.content = tokens.bg;

    const statusBarMeta = document.querySelector<HTMLMetaElement>(
      'meta[name="apple-mobile-web-app-status-bar-style"]'
    );
    if (statusBarMeta) {
      statusBarMeta.content = theme.isDark ? 'black-translucent' : 'default';
    }

    // Legacy key compatibility
    window.localStorage.setItem(
      'career-buddy-theme',
      theme.isDark ? 'dark' : 'light'
    );
  }, [
    colorTheme,
    glassTransparency,
    glassOnAllThemes,
    glassStyle,
    glassAmbientGlow,
  ]);

  return null;
};
