import React, { useMemo, useState } from 'react';
import { Lightbulb, X } from 'lucide-react';
import { useMockStore } from '../../../shared/store/mockStore';
import { getColorTheme } from '../../../shared/theme/themes';
import { getOnboardingPrimaryButtonStyle } from '../onboardingTheme';

interface RoomHintHotspotProps {
  hintId: string;
  title: string;
  description: string;
  badge?: string;
  className?: string;
}

export const RoomHintHotspot: React.FC<RoomHintHotspotProps> = ({
  hintId,
  title,
  description,
  badge = 'Quick tip',
  className = '',
}) => {
  const { role, appearance, onboarding, tourActive, markViewHintSeen } =
    useMockStore();
  const [expanded, setExpanded] = useState(true);

  const activeTheme = getColorTheme(appearance?.colorTheme);
  const isLiquidGlass = activeTheme.id === 'liquid-glass';
  const primaryBtnStyle = useMemo(
    () => getOnboardingPrimaryButtonStyle(activeTheme),
    [activeTheme]
  );

  // Strict role isolation, respect hintsEnabled toggle, hide while core tour runs, hide once seen
  if (
    role !== 'learner' ||
    !onboarding?.hintsEnabled ||
    onboarding.seenViewHints?.includes(hintId) ||
    tourActive
  ) {
    return null;
  }

  return (
    <div
      role="note"
      aria-label={`${badge}: ${title}`}
      data-room-hint={hintId}
      className={`no-print rounded-2xl border p-3 shadow-sm transition-all sm:px-4 sm:py-3 ${
        isLiquidGlass ? 'cb-glass-card' : ''
      } ${className}`}
      style={{
        ...(isLiquidGlass
          ? {}
          : {
              backgroundColor: activeTheme.tokens.surface,
              borderColor: `color-mix(in srgb, ${activeTheme.tokens.primary} 42%, ${activeTheme.tokens.border})`,
            }),
        color: activeTheme.tokens.text,
      }}
    >
      <div className="flex items-start gap-3">
        {/* Pulsing Hotspot Dot Button */}
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          aria-label={expanded ? `Hide ${badge}` : `Show ${badge}`}
          title={expanded ? 'Hide tip' : 'Show tip'}
          className="relative mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full focus:outline-none focus-visible:ring-2"
          style={{
            backgroundColor: activeTheme.tokens.primarySoft,
            color: activeTheme.tokens.primaryText,
          }}
        >
          <span
            aria-hidden="true"
            className="onboarding-hotspot-pulse pointer-events-none absolute inset-0 rounded-full"
            style={{
              backgroundColor: activeTheme.tokens.primary,
              opacity: 0.35,
            }}
          />
          <Lightbulb className="relative h-3.5 w-3.5" />
        </button>

        {/* Body */}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
              <span
                className="shrink-0 rounded-full px-2.5 py-0.5 font-game text-xs font-bold uppercase tracking-wider"
                style={{
                  backgroundColor: activeTheme.tokens.primarySoft,
                  color: activeTheme.tokens.primaryText,
                }}
              >
                {badge}
              </span>
              <p
                className="font-display text-sm font-bold leading-snug"
                style={{ color: activeTheme.tokens.text }}
              >
                {title}
              </p>
            </div>

            <button
              type="button"
              onClick={() => markViewHintSeen(hintId)}
              aria-label={`Dismiss ${title}`}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md opacity-80 transition hover:opacity-100"
              style={{ color: activeTheme.tokens.textMuted }}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {expanded && (
            <div className="mt-2 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <p
                className="text-[13px] leading-relaxed"
                style={{
                  color: activeTheme.isDark ? '#cbd5e1' : activeTheme.tokens.textMuted,
                }}
              >
                {description}
              </p>
              <button
                type="button"
                onClick={() => markViewHintSeen(hintId)}
                className="inline-flex min-h-[32px] shrink-0 items-center justify-center self-start rounded-xl px-3.5 py-1 text-xs font-bold shadow-2xs transition hover:brightness-95 focus:outline-none focus-visible:ring-2 sm:self-center"
                style={primaryBtnStyle}
              >
                Got it
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
