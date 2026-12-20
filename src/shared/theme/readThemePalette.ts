import * as THREE from 'three';

export interface ActiveThemePalette {
  themeId: string;
  isDark: boolean;
  isHalloween: boolean;
  primaryHex: string;
  accentHex: string;
  bgHex: string;
  primaryColor: THREE.Color;
  accentColor: THREE.Color;
  bgColor: THREE.Color;
}

/**
 * Reads the live CSS custom properties set by ThemeSync onto <html>
 * so Three.js 3D scenes stay synchronized with all 8 user-selected color themes.
 */
export function readThemePalette(): ActiveThemePalette {
  const root = document.documentElement;
  const styles = window.getComputedStyle(root);
  const themeId = root.dataset.theme || 'ocean';
  const isDark = root.classList.contains('dark');
  const isHalloween = themeId === 'halloween';

  const primaryHex = styles.getPropertyValue('--cb-primary').trim() || '#0d9488';
  const accentHex = styles.getPropertyValue('--cb-accent').trim() || '#06b6d4';
  const bgHex =
    styles.getPropertyValue('--cb-bg').trim() || (isDark ? '#090f1d' : '#f6f8fb');

  return {
    themeId,
    isDark,
    isHalloween,
    primaryHex,
    accentHex,
    bgHex,
    primaryColor: new THREE.Color(primaryHex),
    accentColor: new THREE.Color(accentHex),
    bgColor: new THREE.Color(bgHex),
  };
}
