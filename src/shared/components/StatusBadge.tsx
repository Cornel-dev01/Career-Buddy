import React from 'react';
import { TaskStatus } from '../types/ecr';

interface StatusBadgeProps {
  status: TaskStatus;
  size?: 'sm' | 'md';
}

const STATUS_STYLES: Record<
  TaskStatus,
  { label: string; classes: string; dot: string }
> = {
  completed: {
    label: 'Completed',
    classes:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/35',
    dot: 'bg-emerald-500',
  },
  in_progress: {
    label: 'In Progress',
    classes:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/35',
    dot: 'bg-amber-500',
  },
  not_started: {
    label: 'Not Started',
    classes:
      'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800/80 dark:text-slate-300 dark:border-slate-700',
    dot: 'bg-slate-400',
  },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'sm' }) => {
  const cfg = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${
        size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-xs'
      } ${cfg.classes}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
};
