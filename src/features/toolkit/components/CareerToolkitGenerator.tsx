import React, { useState } from 'react';
import {
  FileText,
  GraduationCap,
  Printer,
  Bookmark,
  Sparkles,
  MapPin,
  Calendar,
  Award,
  CheckCircle2,
} from 'lucide-react';
import { useMockStore } from '../../../shared/store/mockStore';
import { OpportunityCategory } from '../../../shared/types/ecr';

type ToolkitTab = 'cv' | 'opportunities';
type OpportunityFilter = 'all' | OpportunityCategory;

const CATEGORY_LABELS: Record<OpportunityCategory, string> = {
  bursary: 'Bursary / Scholarship',
  university_program: 'University Program',
  internship_gap_year: 'Internship / Gap Year',
};

export const CareerToolkitGenerator: React.FC = () => {
  const { ecr, toggleBursarySaved } = useMockStore();
  const { learner, graduation, curriculum, diagnosis, discovery } = ecr;
  const { cvPreview, bursaryMatches } = graduation.careerToolkit;

  const [activeTab, setActiveTab] = useState<ToolkitTab>('cv');
  const [oppFilter, setOppFilter] = useState<OpportunityFilter>('all');
  const [onlyActiveAligned, setOnlyActiveAligned] = useState(true);

  const activeCareers = diagnosis.reports.filter((r) => r.isSelectedPath);
  const activeCareerIds = new Set(curriculum.selectedCareerIds);

  // Dynamically populate CV fields from completed LMS side projects, skills, and subjects
  const completedSideProjects = curriculum.growthPlanModules.filter(
    (m) => m.type === 'side_project' && m.status === 'completed'
  );
  const dynamicSkills = Array.from(
    new Set([
      ...activeCareers.flatMap((c) => c.keySkills),
      ...graduation.portfolioItems.flatMap((p) => p.skillsDemonstrated),
    ])
  );
  const dynamicSubjects = curriculum.subjectRecommendations.map(
    (s) => `${s.subject} (Current: ${s.currentGrade} → Target: ${s.targetGrade})`
  );
  const dynamicHeadline =
    activeCareers.length > 0
      ? `${learner.grade} STEM & Design Explorer · Aspiring ${activeCareers
          .map((c) => c.title)
          .join(' & ')}`
      : cvPreview.headline;

  const filteredOpportunities = bursaryMatches
    .filter((item) => {
      if (oppFilter !== 'all' && item.category !== oppFilter) return false;
      if (onlyActiveAligned && activeCareerIds.size > 0) {
        return item.alignedCareerIds.some((id) => activeCareerIds.has(id));
      }
      return true;
    })
    .sort((a, b) => b.matchPercentage - a.matchPercentage);

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
      {/* Toolkit Header + Tabs (hidden on print) */}
      <div className="no-print flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800">
            <Sparkles className="h-3.5 w-3.5" />
            Interactive Career Toolkit Generator
          </span>
          <h2 className="mt-2 font-display text-xl font-bold text-slate-900">
            Launch-Ready CV &amp; Matched Next Steps
          </h2>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1">
          <button
            type="button"
            onClick={() => setActiveTab('cv')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              activeTab === 'cv'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Auto-Generated High School CV</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('opportunities')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              activeTab === 'opportunities'
                ? 'bg-indigo-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <GraduationCap className="h-3.5 w-3.5" />
            <span>Matched Bursaries &amp; Next Steps</span>
          </button>
        </div>
      </div>

      {/* TAB 1: AUTO-GENERATED HIGH SCHOOL CV */}
      {activeTab === 'cv' && (
        <div className="mt-5 space-y-4">
          <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50/60 px-4 py-3 text-xs">
            <span className="text-teal-950">
              Auto-synced from {learner.preferredName}&apos;s active careers,{' '}
              <strong>{completedSideProjects.length}</strong> completed LMS side projects, and{' '}
              <strong>{graduation.portfolioItems.length}</strong> portfolio artifacts.
            </span>
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-800"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print / Export PDF</span>
            </button>
          </div>

          {/* Printable CV Sheet */}
          <div className="print-cv-sheet mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-[#FAFBFD] p-8 shadow-xs">
            {/* CV Top Header */}
            <header className="border-b-2 border-teal-700 pb-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                  {learner.name}
                </h3>
                <span className="text-xs font-semibold text-slate-500">
                  {learner.school} · {learner.grade}
                </span>
              </div>
              <p className="mt-1 text-sm font-semibold text-teal-800">
                {dynamicHeadline}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                {cvPreview.personalStatement}
              </p>
            </header>

            <div className="mt-6 grid gap-6 md:grid-cols-12">
              {/* Left Column: Education, Skills, Honors */}
              <div className="space-y-5 md:col-span-5">
                <div>
                  <h4 className="border-b border-slate-200 pb-1 font-display text-xs font-bold uppercase tracking-wider text-slate-500">
                    Academic Track
                  </h4>
                  <p className="mt-2 text-xs font-bold text-slate-900">
                    {cvPreview.education.school}
                  </p>
                  <p className="text-xs text-slate-600">{cvPreview.education.grade}</p>
                  <ul className="mt-2 space-y-1 text-xs text-slate-700">
                    {dynamicSubjects.map((s) => (
                      <li key={s} className="flex items-start gap-1.5">
                        <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-teal-700" />
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="border-b border-slate-200 pb-1 font-display text-xs font-bold uppercase tracking-wider text-slate-500">
                    Verified Skills &amp; Competencies
                  </h4>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {dynamicSkills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="border-b border-slate-200 pb-1 font-display text-xs font-bold uppercase tracking-wider text-slate-500">
                    Activities &amp; Honors
                  </h4>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-700">
                    {cvPreview.activitiesAndAwards.map((act) => (
                      <li key={act}>{act}</li>
                    ))}
                    {graduation.achievements
                      .filter((a) => a.unlocked)
                      .slice(0, 2)
                      .map((a) => (
                        <li key={a.id}>{a.title} Badge</li>
                      ))}
                  </ul>
                </div>
              </div>

              {/* Right Column: Projects & Portfolio Evidence */}
              <div className="space-y-5 md:col-span-7">
                <div>
                  <h4 className="border-b border-slate-200 pb-1 font-display text-xs font-bold uppercase tracking-wider text-slate-500">
                    Applied Projects &amp; Prototypes
                  </h4>
                  <div className="mt-3 space-y-3">
                    {graduation.portfolioItems.map((item) => (
                      <div key={item.id} className="text-xs">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="font-display font-bold text-slate-900">
                            {item.title}
                          </p>
                          <span className="shrink-0 text-[11px] text-slate-500">
                            {item.completedDate}
                          </span>
                        </div>
                        <p className="text-[11px] font-semibold text-indigo-700">
                          {item.careerPath} · {item.artifactType}
                        </p>
                        <p className="mt-1 leading-relaxed text-slate-600">
                          {item.summary}
                        </p>
                      </div>
                    ))}

                    {completedSideProjects
                      .filter((m) => m.submittedReflection || m.submittedProjectUrl)
                      .map((mod) => (
                        <div key={mod.id} className="text-xs">
                          <p className="font-display font-bold text-slate-900">
                            {mod.title}
                          </p>
                          <p className="text-[11px] font-semibold text-teal-800">
                            LMS Capstone Module · {mod.careerTag}
                          </p>
                          {mod.submittedReflection && (
                            <p className="mt-1 text-slate-600">
                              {mod.submittedReflection}
                            </p>
                          )}
                          {mod.submittedProjectUrl && (
                            <p className="mt-0.5 text-[11px] text-indigo-700 underline">
                              {mod.submittedProjectUrl}
                            </p>
                          )}
                        </div>
                      ))}
                  </div>
                </div>

                <div>
                  <h4 className="border-b border-slate-200 pb-1 font-display text-xs font-bold uppercase tracking-wider text-slate-500">
                    Personal Direction Statement
                  </h4>
                  <p className="mt-2 text-xs italic text-slate-600">
                    &ldquo;{discovery.intake.farFetchedDreams}&rdquo;
                  </p>
                  <p className="mt-2 text-[11px] text-slate-500">
                    Clinical Mentorship Reference: {learner.mentorName} (
                    {learner.mentorCredential})
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MATCHED BURSARIES & NEXT STEPS */}
      {activeTab === 'opportunities' && (
        <div className="mt-5 space-y-4">
          {/* Filter Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['all', 'All Opportunities'],
                  ['bursary', 'Bursaries & Scholarships'],
                  ['university_program', 'University Programs'],
                  ['internship_gap_year', 'Internships & Gap Year'],
                ] as [OpportunityFilter, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setOppFilter(key)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    oppFilter === key
                      ? 'bg-indigo-700 text-white'
                      : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={onlyActiveAligned}
                onChange={(e) => setOnlyActiveAligned(e.target.checked)}
                className="h-4 w-4 rounded accent-teal-700"
              />
              <span>
                Filter to active career paths (
                {activeCareers.map((c) => c.title).join(', ') || 'All'})
              </span>
            </label>
          </div>

          {/* Opportunity Cards */}
          <div className="grid gap-4 md:grid-cols-2">
            {filteredOpportunities.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-slate-50/50 p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-indigo-800">
                        <Award className="h-3 w-3" />
                        {CATEGORY_LABELS[item.category]}
                      </span>
                      <h3 className="mt-1.5 font-display text-base font-bold text-slate-900">
                        {item.name}
                      </h3>
                      <p className="text-xs font-medium text-slate-500">
                        {item.provider} · {item.field}
                      </p>
                    </div>

                    <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-1 font-display text-xs font-bold text-emerald-800">
                      {item.matchPercentage}% Fit
                    </span>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-slate-600">
                    {item.eligibilityHighlight}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-teal-700" />
                      {item.location}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-indigo-700" />
                      Deadline: {item.deadline}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-3">
                  <span className="text-xs font-bold text-slate-800">
                    {item.awardValue}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleBursarySaved(item.id)}
                    className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                      item.saved
                        ? 'border-amber-300 bg-amber-50 text-amber-900'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    {item.saved ? 'Saved to Shortlist' : 'Save Opportunity'}
                  </button>
                </div>
              </article>
            ))}

            {filteredOpportunities.length === 0 && (
              <div className="col-span-full rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
                No opportunities match the current filter. Try unchecking &ldquo;Filter to active career paths&rdquo; or switching categories.
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
