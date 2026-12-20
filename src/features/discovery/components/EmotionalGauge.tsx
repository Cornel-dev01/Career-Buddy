import React from 'react';

interface EmotionalGaugeProps {
  label: string;
  value: number; // 1 - 10
  tone: 'amber' | 'emerald' | 'teal' | 'indigo';
  caption?: string;
}

const TONE_COLORS: Record<
  EmotionalGaugeProps['tone'],
  { stroke: string; track: string; text: string; bg: string }
> = {
  amber: {
    stroke: '#D97706',
    track: 'color-mix(in srgb, #D97706 20%, var(--cb-surface-muted))',
    text: 'text-amber-800 dark:text-amber-300',
    bg: 'bg-amber-50/60 border-amber-200/80 dark:border-amber-500/30',
  },
  emerald: {
    stroke: '#059669',
    track: 'color-mix(in srgb, #059669 20%, var(--cb-surface-muted))',
    text: 'text-emerald-800 dark:text-emerald-300',
    bg: 'bg-emerald-50/60 border-emerald-200/80 dark:border-emerald-500/30',
  },
  teal: {
    stroke: 'var(--cb-primary, #0F766E)',
    track: 'var(--cb-primary-soft, #CCFBF1)',
    text: 'text-teal-800 dark:text-teal-300',
    bg: 'bg-teal-50/60 border-teal-200/80 dark:border-teal-500/35',
  },
  indigo: {
    stroke: '#6366F1',
    track: 'color-mix(in srgb, #6366F1 20%, var(--cb-surface-muted))',
    text: 'text-indigo-800 dark:text-indigo-300',
    bg: 'bg-indigo-50/60 border-indigo-200/80 dark:border-indigo-500/35',
  },
};

export const EmotionalGauge: React.FC<EmotionalGaugeProps> = ({
  label,
  value,
  tone,
  caption,
}) => {
  const clamped = Math.max(1, Math.min(10, value));
  const pct = clamped / 10;
  const radius = 34;
  const circumference = Math.PI * radius; // semi-circle arc length
  const dashOffset = circumference * (1 - pct);
  const colors = TONE_COLORS[tone];

  return (
    <div className={`flex flex-col items-center rounded-2xl border p-3.5 ${colors.bg}`}>
      <svg
        viewBox="0 0 90 54"
        className="h-14 w-24 overflow-visible"
        role="img"
        aria-label={`${label}: ${clamped} out of 10`}
      >
        {/* Background semi-circle */}
        <path
          d="M 11 45 A 34 34 0 0 1 79 45"
          fill="none"
          stroke={colors.track}
          strokeWidth="8"
          strokeLinecap="round"
        />
        {/* Active arc */}
        <path
          d="M 11 45 A 34 34 0 0 1 79 45"
          fill="none"
          stroke={colors.stroke}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-300"
        />
        <text
          x="45"
          y="42"
          textAnchor="middle"
          className="fill-[var(--cb-text)] font-display text-[15px] font-bold"
        >
          {clamped}/10
        </text>
      </svg>

      <p className={`mt-1 text-xs font-bold ${colors.text}`}>{label}</p>
      {caption && (
        <p className="mt-0.5 text-center text-[11px] text-slate-500">{caption}</p>
      )}
    </div>
  );
};
