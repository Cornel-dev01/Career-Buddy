import { useLayoutEffect } from 'react';
import { useMockStore } from '../store/mockStore';
import { getColorTheme } from './themes';

/**
 * Synchronizes the active color theme from Zustand to `<html>` (`data-theme`, `.dark` class,
 * and CSS custom properties) so every component and Tailwind token updates seamlessly.
 */
export const ThemeSync: React.FC = () => {
  const colorTheme = useMockStore((s) => s.appearance?.colorTheme ?? 'ocean');

  useLayoutEffect(() => {
    const theme = getColorTheme(colorTheme);
    const root = document.documentElement;
    const { tokens } = theme;

    root.dataset.theme = theme.id;
    root.classList.toggle('dark', theme.isDark);
    root.style.colorScheme = theme.isDark ? 'dark' : 'light';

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

    // Legacy key compatibility
    window.localStorage.setItem(
      'career-buddy-theme',
      theme.isDark ? 'dark' : 'light'
    );
  }, [colorTheme]);

  return null;
};
