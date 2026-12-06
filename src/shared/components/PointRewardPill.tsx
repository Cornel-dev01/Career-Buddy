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
        className={`inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50/90 font-semibold text-emerald-800 ${sizeClasses}`}
      >
        <Check className="h-3 w-3 text-emerald-600" />
        <span>+{points} Points Earned</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full border border-[#0f766e]/25 bg-[#ecfdf5] font-semibold text-[#0f766e] ${sizeClasses}`}
    >
      <Sparkles className="h-3 w-3" />
      <span>+{points} Points</span>
    </span>
  );
};
