import React, { useEffect, useMemo, useState } from 'react';
import { GripVertical } from 'lucide-react';
import { soundEngine } from '../utils/soundEngine';
import { useMockStore } from '../store/mockStore';

export interface TreeNodeItem {
  id: string;
  title: string;
  subtitle?: string;
  meta?: string;
  badge?: string;
  badgeTone?: 'teal' | 'emerald' | 'amber' | 'slate' | 'cyan';
  dotColor?: string;
  chips?: string[];
  actionLabel?: string;
  onAction?: () => void;
  highlighted?: boolean;
}

export interface TreeFilterOption {
  key: string;
  label: string;
  count?: number;
  dotClass?: string;
}

interface InteractiveTree2DProps {
  rootTitle: string;
  rootSubtitle?: string;
  rootBadge?: string;
  rootIcon?: React.ReactNode;
  nodes: TreeNodeItem[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  filters?: TreeFilterOption[];
  activeFilter?: string;
  onFilterChange?: (key: string) => void;
  emptyMessage?: string;
  hintText?: string;
  className?: string;
}

const BADGE_TONES: Record<NonNullable<TreeNodeItem['badgeTone']>, string> = {
  teal: 'border-teal-300/60 bg-teal-50 text-teal-800 dark:border-teal-500/40 dark:bg-teal-500/15 dark:text-teal-200',
  emerald:
    'border-emerald-300/60 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-200',
  amber:
    'border-amber-300/60 bg-amber-50 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200',
  cyan: 'border-cyan-300/60 bg-cyan-50 text-cyan-800 dark:border-cyan-500/40 dark:bg-cyan-500/15 dark:text-cyan-200',
  slate:
    'border-slate-300/70 bg-slate-100 text-slate-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300',
};

export const InteractiveTree2D: React.FC<InteractiveTree2DProps> = ({
  rootTitle,
  rootSubtitle,
  rootBadge,
  rootIcon,
  nodes,
  selectedId,
  onSelect,
  filters,
  activeFilter,
  onFilterChange,
  emptyMessage = 'No items match this view yet.',
  hintText = 'Drag any branch to reorder · Click to inspect',
  className = '',
}) => {
  const soundEnabled = useMockStore((s) => s.rewards?.soundEnabled ?? true);
  const [order, setOrder] = useState<string[]>(() => nodes.map((n) => n.id));
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  // Preserve custom user drag order while seamlessly adding new nodes or removing filtered ones
  useEffect(() => {
    setOrder((prev) => {
      const incomingIds = nodes.map((n) => n.id);
      const kept = prev.filter((id) => incomingIds.includes(id));
      const added = incomingIds.filter((id) => !kept.includes(id));
      return [...kept, ...added];
    });
  }, [nodes]);

  const orderedNodes = useMemo(() => {
    const map = new Map(nodes.map((n) => [n.id, n]));
    return order
      .map((id) => map.get(id))
      .filter((n): n is TreeNodeItem => Boolean(n));
  }, [nodes, order]);

  const handleDrop = (targetId: string) => {
    if (!draggingId || draggingId === targetId) {
      setDraggingId(null);
      setDragOverId(null);
      return;
    }
    setOrder((prev) => {
      const next = [...prev];
      const fromIdx = next.indexOf(draggingId);
      const toIdx = next.indexOf(targetId);
      if (fromIdx === -1 || toIdx === -1) return prev;
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
    soundEngine.click(soundEnabled);
    setDraggingId(null);
    setDragOverId(null);
  };

  return (
    <div className={`hud-panel p-3 shadow-xs sm:p-5 ${className}`}>
      {/* Root Node */}
      <div className="rounded-xl border border-teal-300/60 bg-[var(--cb-surface-alt)] p-3 sm:p-3.5 dark:border-teal-500/35">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-start gap-2 sm:items-center sm:gap-2.5">
            {rootIcon && (
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-600/15 text-teal-600 sm:h-9 sm:w-9 sm:rounded-xl dark:text-teal-300">
                {rootIcon}
              </span>
            )}
            <div className="min-w-0">
              <h3 className="font-game text-xs font-bold uppercase tracking-wider text-slate-900 sm:text-sm dark:text-white">
                {rootTitle}
              </h3>
              {rootSubtitle && (
                <p className="mt-0.5 text-[11px] leading-snug text-slate-500 sm:text-xs dark:text-slate-400">
                  {rootSubtitle}
                </p>
              )}
            </div>
          </div>
          {rootBadge && (
            <span className="shrink-0 whitespace-nowrap rounded-full border border-teal-300/60 bg-teal-50 px-2 py-0.5 font-game text-[10px] font-bold text-teal-800 sm:px-2.5 sm:text-[11px] dark:border-teal-500/40 dark:bg-teal-500/15 dark:text-teal-200">
              {rootBadge}
            </span>
          )}
        </div>

        {/* Optional Filter Bar */}
        {filters && filters.length > 0 && onFilterChange && (
          <div className="mt-2.5 flex flex-nowrap items-center gap-1.5 overflow-x-auto border-t border-[var(--cb-border)] pt-2.5 pb-0.5 sm:mt-3 sm:flex-wrap sm:pt-3">
            {filters.map((f) => {
              const isActive = activeFilter === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => onFilterChange(f.key)}
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                    isActive
                      ? 'border-teal-500 bg-teal-600 text-white shadow-2xs'
                      : 'border-[var(--cb-border)] bg-[var(--cb-surface)] text-slate-600 hover:border-teal-400 dark:text-slate-300'
                  }`}
                >
                  {f.dotClass && (
                    <span className={`h-2 w-2 rounded-full ${f.dotClass}`} />
                  )}
                  <span>{f.label}</span>
                  {typeof f.count === 'number' && (
                    <span className="opacity-75">({f.count})</span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Tree Trunk & Branches */}
      {orderedNodes.length === 0 ? (
        <p className="mt-3 rounded-xl border border-dashed border-[var(--cb-border)] px-4 py-3 text-center text-xs text-slate-500 dark:text-slate-400">
          {emptyMessage}
        </p>
      ) : (
        <div className="relative ml-2 mt-2 space-y-2 border-l-2 border-dashed border-teal-500/40 pl-3.5 pt-1.5 sm:ml-6 sm:space-y-2.5 sm:pl-6 sm:pt-2">
          {orderedNodes.map((node) => {
            const isSelected = selectedId === node.id || node.highlighted;
            const isDragging = draggingId === node.id;
            const isDropTarget = dragOverId === node.id && draggingId !== node.id;

            return (
              <div key={node.id} className="relative">
                {/* Horizontal branch connector */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -left-3.5 top-1/2 h-0.5 w-3.5 -translate-y-1/2 bg-teal-500/40 sm:-left-6 sm:w-6"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -left-[19px] top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full border-2 border-[var(--cb-surface)] sm:-left-[29px]"
                  style={{
                    backgroundColor: node.dotColor ?? 'var(--cb-primary, #0d9488)',
                  }}
                />

                <div
                  draggable
                  onDragStart={(e) => {
                    setDraggingId(node.id);
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', node.id);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dragOverId !== node.id) setDragOverId(node.id);
                  }}
                  onDragLeave={() => {
                    if (dragOverId === node.id) setDragOverId(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleDrop(node.id);
                  }}
                  onDragEnd={() => {
                    setDraggingId(null);
                    setDragOverId(null);
                  }}
                  onClick={() => onSelect?.(node.id)}
                  role={onSelect ? 'button' : undefined}
                  tabIndex={onSelect ? 0 : undefined}
                  onKeyDown={(e) => {
                    if (onSelect && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      onSelect(node.id);
                    }
                  }}
                  className={`group flex flex-col justify-between gap-2 rounded-xl border p-2.5 transition sm:flex-row sm:flex-wrap sm:items-center sm:gap-3 sm:p-3 ${
                    onSelect ? 'cursor-pointer' : 'cursor-grab'
                  } ${
                    isDragging
                      ? 'opacity-45 scale-[0.99]'
                      : isDropTarget
                      ? 'border-dashed border-teal-500 bg-teal-50/70 ring-2 ring-teal-500/25 dark:bg-teal-500/15'
                      : isSelected
                      ? 'border-teal-500 bg-teal-50/60 shadow-2xs dark:border-teal-400 dark:bg-teal-500/15'
                      : 'border-[var(--cb-border)] bg-[var(--cb-surface)] hover:border-teal-400/70 hover:bg-[var(--cb-surface-alt)]'
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-start gap-2 sm:gap-2.5">
                    <span
                      title="Drag to reorder"
                      className="mt-0.5 hidden shrink-0 cursor-grab text-slate-400 transition group-hover:text-teal-500 active:cursor-grabbing sm:inline-flex"
                    >
                      <GripVertical className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      {node.meta && (
                        <div className="flex flex-wrap items-center justify-between gap-1.5 sm:inline-flex sm:mr-2">
                          <span className="font-game text-[10px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                            {node.meta}
                          </span>
                          {node.badge && (
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold sm:hidden ${
                                BADGE_TONES[node.badgeTone ?? 'teal']
                              }`}
                            >
                              {node.badge}
                            </span>
                          )}
                        </div>
                      )}
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 sm:mt-0 sm:inline-flex sm:gap-2">
                        <p className="font-display text-sm font-bold leading-snug text-slate-900 sm:truncate dark:text-white">
                          {node.title}
                        </p>
                        {node.badge && (
                          <span
                            className={`${
                              node.meta ? 'hidden sm:inline-flex' : 'inline-flex'
                            } rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                              BADGE_TONES[node.badgeTone ?? 'teal']
                            }`}
                          >
                            {node.badge}
                          </span>
                        )}
                      </div>
                      {node.subtitle && (
                        <p className="mt-0.5 text-[11px] leading-snug text-slate-600 sm:text-xs sm:leading-relaxed dark:text-slate-300">
                          {node.subtitle}
                        </p>
                      )}
                      {node.chips && node.chips.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1.5 sm:mt-2">
                          {node.chips.map((chip, idx) => (
                            <span
                              key={`${node.id}-chip-${idx}`}
                              className="rounded-lg border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-2 py-0.5 text-[10.5px] font-medium text-slate-700 sm:text-[11px] dark:text-slate-200"
                            >
                              {chip}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {node.actionLabel && node.onAction && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        node.onAction?.();
                      }}
                      className="inline-flex min-h-[36px] w-full shrink-0 items-center justify-center rounded-lg bg-teal-600 px-3 py-1.5 font-game text-[11px] font-bold uppercase tracking-wider text-white shadow-2xs transition hover:bg-teal-700 sm:min-h-0 sm:w-auto"
                    >
                      {node.actionLabel}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {hintText && orderedNodes.length > 1 && (
        <p className="mt-2.5 hidden text-right text-[11px] text-slate-400 sm:mt-3 sm:block dark:text-slate-500">
          {hintText}
        </p>
      )}
    </div>
  );
};
