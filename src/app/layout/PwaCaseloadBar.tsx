import React from 'react';
import { Users } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { useMockStore } from '../../shared/store/mockStore';

const STAGE_IDS = new Set([
  'discovery',
  'diagnosis',
  'curriculum',
  'checkins',
  'graduation',
]);

/**
 * Compact mobile PWA caseload switcher bar for Career Doctors.
 * Preserves active-student selection and Confidence/Anxiety readouts
 * when the desktop/mobile sidebar is omitted in PWA mode.
 */
export const PwaCaseloadBar: React.FC = () => {
  const {
    role,
    activeSection,
    learnerId,
    confidenceLevel,
    anxietyLevel,
    mentorCaseload,
    selectCaseloadStudent,
  } = useMockStore(
    useShallow((s) => ({
      role: s.role,
      activeSection: s.activeSection,
      learnerId: s.ecr.learner.id,
      confidenceLevel: s.ecr.discovery.emotionalMapping.confidenceLevel,
      anxietyLevel: s.ecr.discovery.emotionalMapping.anxietyLevel,
      mentorCaseload: s.mentorCaseload,
      selectCaseloadStudent: s.selectCaseloadStudent,
    }))
  );

  if (role !== 'doctor' || !STAGE_IDS.has(activeSection)) {
    return null;
  }

  const caseload = mentorCaseload ?? [];

  return (
    <div className="no-print border-b border-[var(--cb-border)] bg-[var(--cb-surface-alt)]/95 px-3 py-2">
      <div className="mx-auto flex w-full max-w-[1680px] flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-teal-500/15 text-teal-700 dark:text-teal-300">
            <Users className="h-3.5 w-3.5" />
          </span>
          <label htmlFor="pwa-caseload-switcher" className="sr-only">
            Switch active student
          </label>
          <select
            id="pwa-caseload-switcher"
            value={learnerId}
            onChange={(e) => selectCaseloadStudent(e.target.value)}
            className="min-h-[36px] min-w-[140px] flex-1 truncate rounded-xl border border-[var(--cb-border)] bg-white px-2.5 py-1.5 text-xs font-semibold text-[var(--cb-text)] outline-none focus:border-teal-600 dark:bg-slate-800"
          >
            {caseload.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.ecr.learner.name} · {entry.ecr.learner.grade}
              </option>
            ))}
          </select>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 text-[10.5px] font-bold sm:text-[11px]">
          <span className="rounded-lg border border-emerald-200/80 bg-emerald-50 px-2 py-1 text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300">
            Conf {confidenceLevel}/10
          </span>
          <span className="rounded-lg border border-amber-200/80 bg-amber-50 px-2 py-1 text-amber-800 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300">
            Anx {anxietyLevel}/10
          </span>
        </div>
      </div>
    </div>
  );
};
