import React, { useState } from 'react';
import {
  BookOpenCheck,
  LayoutList,
  GanttChart,
  Sparkles,
} from 'lucide-react';
import { computeEcrMetrics, useMockStore } from '../../../shared/store/mockStore';
import { StatusBadge } from '../../../shared/components/StatusBadge';
import { SubjectAdvisorWidget } from './SubjectAdvisorWidget';
import { MoodleCourseWorkspace } from './MoodleCourseWorkspace';
import { LivingRoadmapTimeline } from './LivingRoadmapTimeline';

type CurriculumTab = 'workspace' | 'roadmap';

export const CurriculumView: React.FC = () => {
  const { ecr, role } = useMockStore();
  const { curriculum, diagnosis } = ecr;
  const metrics = computeEcrMetrics(ecr);
  const [activeTab, setActiveTab] = useState<CurriculumTab>('workspace');

  const selectedReports = diagnosis.reports.filter((r) => r.isSelectedPath);

  return (
    <div className="space-y-6">
      {/* Stage Header & Live Progress */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
                <BookOpenCheck className="h-3.5 w-3.5" />
                Stage 3 · Personalized Curriculum
              </span>
              <StatusBadge status={curriculum.status} />
              {role === 'doctor' && (
                <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800 dark:bg-teal-500/15 dark:text-teal-200">
                  Doctor Oversight View
                </span>
              )}
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold text-slate-900">
              {curriculum.planTitle}
            </h1>
            <p className="mt-1 text-sm text-slate-600">{curriculum.planSubtitle}</p>

            {/* Selected Career Tags */}
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-slate-500">Tailored Paths:</span>
              {selectedReports.length === 0 ? (
                <span className="text-slate-500">
                  Select 1–2 Primary Paths in Stage 2 (Diagnosis)
                </span>
              ) : (
                selectedReports.map((rep) => (
                  <span
                    key={rep.id}
                    className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-3 py-0.5 font-semibold text-teal-900"
                  >
                    <Sparkles className="h-3 w-3" />
                    {rep.title}
                  </span>
                ))
              )}
            </div>
          </div>

          {/* Live Progress Bar */}
          <div className="min-w-[230px] rounded-2xl border border-slate-200 bg-slate-50/90 p-4">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-slate-600">Curriculum Progress</span>
              <span className="font-display text-sm font-bold text-teal-700">
                {metrics.curriculumPercent}%
              </span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-teal-600 transition-all duration-300"
                style={{ width: `${metrics.curriculumPercent}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] text-slate-500">
              {metrics.completedModules}/{metrics.totalModules} modules completed ·{' '}
              <strong className="text-slate-700">{metrics.earnedXp} XP</strong>
            </p>
          </div>
        </div>

        {/* Synchronized Tab Switcher */}
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() => setActiveTab('workspace')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === 'workspace'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
            }`}
          >
            <LayoutList className="h-4 w-4" />
            <span>Moodle Course &amp; Module Workspace</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('roadmap')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === 'roadmap'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
            }`}
          >
            <GanttChart className="h-4 w-4" />
            <span>Living 1-Year Roadmap Timeline</span>
          </button>
        </div>
      </section>

      {/* High School Subject Advisor Widget */}
      <SubjectAdvisorWidget />

      {/* Synchronized Tab Body */}
      {activeTab === 'workspace' ? (
        <MoodleCourseWorkspace />
      ) : (
        <LivingRoadmapTimeline />
      )}
    </div>
  );
};
