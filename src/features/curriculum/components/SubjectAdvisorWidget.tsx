import React, { useState } from 'react';
import {
  GraduationCap,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useMockStore } from '../../../shared/store/mockStore';
import { evaluateSubjectMatches } from '../../../shared/utils/subjectMatch';

export const SubjectAdvisorWidget: React.FC = () => {
  const { ecr, setActiveSection } = useMockStore();
  const [expanded, setExpanded] = useState(true);

  const selectedCareers = ecr.diagnosis.reports.filter((r) => r.isSelectedPath);

  // Deduplicate required subjects across all selected careers
  const mergedRequiredMap = new Map<
    string,
    {
      subject: string;
      targetGrade: string;
      recommendedTier: string;
      importance: 'core' | 'recommended';
      careers: string[];
    }
  >();

  selectedCareers.forEach((career) => {
    career.requiredHighSchoolSubjects.forEach((req) => {
      const key = req.subject.toLowerCase();
      const existing = mergedRequiredMap.get(key);
      if (existing) {
        if (!existing.careers.includes(career.title)) {
          existing.careers.push(career.title);
        }
        if (req.importance === 'core') existing.importance = 'core';
      } else {
        mergedRequiredMap.set(key, {
          ...req,
          careers: [career.title],
        });
      }
    });
  });

  const requiredList = Array.from(mergedRequiredMap.values());
  const evaluations = evaluateSubjectMatches(requiredList, ecr);

  const gapsCount = evaluations.filter((e) => e.status === 'gap').length;
  const liftCount = evaluations.filter((e) => e.status === 'in_progress').length;

  return (
    <section className="rounded-2xl border border-teal-200/90 bg-white shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base font-bold text-slate-900">
                High School Subject Advisor
              </h2>
              {gapsCount > 0 ? (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                  {gapsCount} Subject Switch / Elective Check
                </span>
              ) : (
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                  All Core Subjects Aligned
                </span>
              )}
              {liftCount > 0 && (
                <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800">
                  {liftCount} Mark Boost Target{liftCount > 1 ? 's' : ''}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              Tailored to your Stage 2 selection:{' '}
              {selectedCareers.length > 0
                ? selectedCareers.map((c) => c.title).join(' & ')
                : 'No primary career selected yet'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((p) => !p)}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          <span>{expanded ? 'Collapse' : 'Expand Advisor'}</span>
          {expanded ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {expanded && (
        <div className="border-t border-slate-100 px-5 py-4">
          {selectedCareers.length === 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4 text-xs">
              <span className="text-slate-600">
                Select 1 or 2 Primary Career Paths in Stage 2 (Diagnosis) to generate personalized Grade 11 subject guidance.
              </span>
              <button
                type="button"
                onClick={() => setActiveSection('diagnosis')}
                className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:underline dark:text-teal-300"
              >
                Go to Diagnosis <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {evaluations.map((ev, idx) => {
                const linkedCareers = requiredList[idx]?.careers ?? [];
                const rec = ecr.curriculum.subjectRecommendations.find((r) =>
                  ev.subject.toLowerCase().includes(r.subject.split(' ')[0].toLowerCase())
                );
                return (
                  <div
                    key={ev.subject}
                    className={`rounded-xl border p-3.5 text-xs ${
                      ev.status === 'matched'
                        ? 'border-emerald-200 bg-emerald-50/40'
                        : ev.status === 'in_progress'
                        ? 'border-amber-200 bg-amber-50/40'
                        : 'border-rose-200 bg-rose-50/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {ev.status === 'matched' ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                        ) : (
                          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                        )}
                        <div>
                          <p className="font-display text-sm font-bold text-slate-900">
                            {ev.subject}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {ev.currentGradeLabel} · Target {ev.targetGrade}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          ev.status === 'matched'
                            ? 'bg-emerald-100 text-emerald-800'
                            : ev.status === 'in_progress'
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {ev.status === 'matched'
                          ? 'Prioritize'
                          : ev.status === 'in_progress'
                          ? 'Boost Mark'
                          : 'Consider Adding'}
                      </span>
                    </div>

                    <p className="mt-2 leading-relaxed text-slate-700">
                      {rec?.doctorGuidance ?? ev.note}
                    </p>

                    <div className="mt-2.5 flex flex-wrap gap-1">
                      {linkedCareers.map((c) => (
                        <span
                          key={c}
                          className="rounded-md bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200"
                        >
                          For: {c}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
