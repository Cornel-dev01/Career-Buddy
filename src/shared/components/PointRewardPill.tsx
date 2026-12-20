import React from 'react';
import { Check, Sparkles } from 'lucide-react';

interface PointRewardPillProps {
  points: number;
  earned?: boolean;
  size?: 'sm' | 'md';
}

export const PointRewardPill: React.FC<PointRewardPillProps> = ({
  points,
  earned = false,
  size = 'md',
}) => {
  const sizeClasses =
    size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]';

  if (earned) {
    return (
      <span
        className={`inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50/90 font-semibold text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-200 ${sizeClasses}`}
      >
        <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-300" />
        <span>+{points} XP Earned</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full border border-teal-300/70 bg-teal-50 font-semibold text-teal-800 dark:border-teal-500/40 dark:bg-teal-500/15 dark:text-teal-200 ${sizeClasses}`}
    >
      <Sparkles className="h-3 w-3" />
      <span>+{points} XP</span>
    </span>
  );
};
