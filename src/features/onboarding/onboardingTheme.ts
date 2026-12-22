import type { CSSProperties } from 'react';
import type { ColorThemeDefinition } from '../../shared/theme/themes';

/**
 * Returns WCAG AA (>= 4.5:1) primary button styling across all 8 app themes.
 * White text fails AA on Dark (#14B8A6), Halloween (#F97316), and Ocean (#0D9488).
 * Never combine with Tailwind's `text-white` class because `html.dark [class~="text-white"]`
 * uses `!important` and would override dark ink on Dark/Halloween themes.
 */
export function getOnboardingPrimaryButtonStyle(
  theme: ColorThemeDefinition
): CSSProperties {
  if (theme.id === 'dark') {
    return {
      backgroundColor: theme.tokens.primary, // #14B8A6
      color: '#090F1D',
    };
  }
  if (theme.id === 'halloween') {
    return {
      backgroundColor: theme.tokens.primary, // #F97316
      color: '#120D1D',
    };
  }
  if (theme.id === 'ocean') {
    return {
      backgroundColor: theme.tokens.primaryHover, // #0F766E
      color: '#FFFFFF',
    };
  }
  return {
    backgroundColor: theme.tokens.primary,
    color: '#FFFFFF',
  };
}
