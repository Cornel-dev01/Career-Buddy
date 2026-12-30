import React, { useState } from 'react';
import {
  Award,
  Bookmark,
  Calendar,
  Check,
  CheckCircle2,
  Edit3,
  FileText,
  GraduationCap,
  MapPin,
  Plus,
  Printer,
  Sparkles,
  Trash2,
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

interface CareerToolkitGeneratorProps {
  controlledTab?: ToolkitTab;
}

export const CareerToolkitGenerator: React.FC<CareerToolkitGeneratorProps> = ({
  controlledTab,
}) => {
  const {
    ecr,
    toggleBursarySaved,
    syncToolkitWithAiDoctor,
    updateCareerToolkitStory,
  } = useMockStore();
  const { learner, graduation, curriculum, diagnosis, discovery } = ecr;
  const { cvPreview, bursaryMatches } = graduation.careerToolkit;

  const [internalTab, setInternalTab] = useState<ToolkitTab>('cv');
  const activeTab = controlledTab ?? internalTab;
  const [oppFilter, setOppFilter] = useState<OpportunityFilter>('all');
  const [onlyActiveAligned, setOnlyActiveAligned] = useState(true);

  // Player-editable Story & CV state
  const [editingStory, setEditingStory] = useState(false);
  const [headlineDraft, setHeadlineDraft] = useState(cvPreview.headline);
  const [statementDraft, setStatementDraft] = useState(cvPreview.personalStatement);
  const [mottoDraft, setMottoDraft] = useState(learner.heroMotto ?? '');
  const [newAward, setNewAward] = useState('');
  const [storySaved, setStorySaved] = useState(false);

  const activeCareers = diagnosis.reports.filter((r) => r.isSelectedPath);
  const activeCareerIds = new Set(curriculum.selectedCareerIds);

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
    cvPreview.headline.trim() ||
    (activeCareers.length > 0
      ? `${learner.grade} Explorer · Aspiring ${activeCareers
          .map((c) => c.title)
          .join(' & ')}`
      : `${learner.grade} Career Buddy Explorer`);

  const filteredOpportunities = bursaryMatches
    .filter((item) => {
      if (oppFilter !== 'all' && item.category !== oppFilter) return false;
      if (onlyActiveAligned && activeCareerIds.size > 0) {
        return item.alignedCareerIds.some((id) => activeCareerIds.has(id));
      }
      return true;
    })
    .sort((a, b) => b.matchPercentage - a.matchPercentage);

  const handleSaveStory = (e: React.FormEvent) => {
    e.preventDefault();
    updateCareerToolkitStory({
      headline: headlineDraft,
      personalStatement: statementDraft,
      heroMotto: mottoDraft,
    });
    setEditingStory(false);
    setStorySaved(true);
    window.setTimeout(() => setStorySaved(false), 2500);
  };

  const handleAddAward = () => {
    if (!newAward.trim()) return;
    updateCareerToolkitStory({
      activitiesAndAwards: [...cvPreview.activitiesAndAwards, newAward.trim()],
    });
    setNewAward('');
  };

  const handleRemoveAward = (idx: number) => {
    updateCareerToolkitStory({
      activitiesAndAwards: cvPreview.activitiesAndAwards.filter((_, i) => i !== idx),
    });
  };

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <section className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-4 shadow-xs sm:p-6">
      {/* Toolkit Header */}
      <div className="no-print flex flex-col justify-between gap-4 border-b border-[var(--cb-border)] pb-5 sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 font-game text-xs font-bold uppercase tracking-wider text-teal-800 dark:bg-teal-500/20 dark:text-teal-200">
            <Sparkles className="h-3.5 w-3.5" />
            {activeTab === 'cv' ? 'Player-Editable Career CV' : 'Matched Opportunities'}
          </span>
          <h2 className="mt-2 font-display text-xl font-bold text-[var(--cb-text)]">
            {activeTab === 'cv'
              ? 'Your Story, CV & Printable Portfolio'
              : 'Bursaries, Degrees & Next-Step Quests'}
          </h2>
        </div>

        {!controlledTab && (
          <div className="inline-flex flex-wrap rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-1">
            <button
              type="button"
              onClick={() => setInternalTab('cv')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                activeTab === 'cv'
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'text-[var(--cb-text-muted)] hover:text-[var(--cb-text)]'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Career CV</span>
            </button>
            <button
              type="button"
              onClick={() => setInternalTab('opportunities')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                activeTab === 'opportunities'
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'text-[var(--cb-text-muted)] hover:text-[var(--cb-text)]'
              }`}
            >
              <GraduationCap className="h-3.5 w-3.5" />
              <span>Opportunities</span>
            </button>
          </div>
        )}
      </div>

      {/* TAB 1: EDITABLE & PRINTABLE HIGH SCHOOL CV */}
      {activeTab === 'cv' && (
        <div className="mt-5 space-y-4">
          <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-200/80 bg-teal-50/70 px-4 py-3 text-xs dark:border-teal-500/35 dark:bg-teal-500/15">
            <span className="text-teal-950 dark:text-teal-100">
              Synced from {learner.preferredName}&apos;s active paths,{' '}
              <strong>{completedSideProjects.length}</strong> LMS side projects, and{' '}
              <strong>{graduation.portfolioItems.length}</strong> showcase builds.
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setHeadlineDraft(cvPreview.headline);
                  setStatementDraft(cvPreview.personalStatement);
                  setMottoDraft(learner.heroMotto ?? '');
                  setEditingStory((v) => !v);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-teal-300 bg-white px-3.5 py-2 text-xs font-semibold text-teal-800 shadow-2xs transition hover:bg-teal-50 dark:border-teal-500/40 dark:bg-teal-950/40 dark:text-teal-200"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>{editingStory ? 'Close Editor' : 'Edit My Story & CV'}</span>
              </button>
              <button
                type="button"
                onClick={() => void syncToolkitWithAiDoctor()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-teal-300 bg-white px-3.5 py-2 text-xs font-semibold text-teal-800 shadow-2xs transition hover:bg-teal-50 dark:border-teal-500/40 dark:bg-teal-950/40 dark:text-teal-200"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Refresh via AI</span>
              </button>
              <button
                type="button"
                onClick={handlePrintPdf}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-700"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print / PDF</span>
              </button>
            </div>
          </div>

          {storySaved && (
            <div className="no-print flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-200">
              <Check className="h-4 w-4" />
              <span>Your CV headline, personal story &amp; motto have been saved!</span>
            </div>
          )}

          {/* Inline Player Story & CV Editor */}
          {editingStory && (
            <form
              onSubmit={handleSaveStory}
              className="no-print space-y-4 rounded-2xl border border-teal-300/70 bg-[var(--cb-surface-alt)] p-5 dark:border-teal-500/40"
            >
              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-[var(--cb-text)]">
                    CV Headline
                  </label>
                  <input
                    type="text"
                    value={headlineDraft}
                    onChange={(e) => setHeadlineDraft(e.target.value)}
                    placeholder="e.g., Grade 10 Creator · Aspiring Game Designer"
                    className="mt-1 w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] px-3 py-2 text-xs text-[var(--cb-text)] outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[var(--cb-text)]">
                    Hero Motto (Shown in Trophy Vault)
                  </label>
                  <input
                    type="text"
                    value={mottoDraft}
                    onChange={(e) => setMottoDraft(e.target.value)}
                    placeholder="e.g., Curious builder making helpful worlds!"
                    className="mt-1 w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] px-3 py-2 text-xs text-[var(--cb-text)] outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[var(--cb-text)]">
                  Personal Story Statement
                </label>
                <textarea
                  rows={3}
                  value={statementDraft}
                  onChange={(e) => setStatementDraft(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-2.5 text-xs text-[var(--cb-text)] outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[var(--cb-text)]">
                  Activities, Clubs &amp; Personal Wins
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    type="text"
                    value={newAward}
                    onChange={(e) => setNewAward(e.target.value)}
                    placeholder="Add a club, sport, hobby win, or award..."
                    className="min-w-0 flex-1 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] px-3 py-2 text-xs text-[var(--cb-text)] outline-none focus:border-teal-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddAward}
                    className="inline-flex items-center gap-1 rounded-xl border border-teal-400 bg-teal-50 px-3 py-2 text-xs font-bold text-teal-800 dark:bg-teal-500/20 dark:text-teal-200"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {cvPreview.activitiesAndAwards.map((act, idx) => (
                    <span
                      key={`${act}-${idx}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--cb-border)] bg-[var(--cb-surface)] px-2.5 py-1 text-[11px] text-[var(--cb-text)]"
                    >
                      <span>{act}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveAward(idx)}
                        aria-label={`Remove ${act}`}
                        className="text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-teal-700"
                >
                  <Check className="h-4 w-4" /> Save Story &amp; CV
                </button>
              </div>
            </form>
          )}

          {/* Printable CV Sheet */}
          <div className="print-cv-sheet mx-auto max-w-4xl rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-4 shadow-xs sm:p-8 print:border-slate-300 print:bg-white print:text-slate-900">
            <header className="border-b-2 border-teal-600 pb-4 dark:border-teal-400">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-2xl font-bold tracking-tight text-[var(--cb-text)] print:text-slate-900">
                  {learner.name}
                </h3>
                <span className="text-xs font-semibold text-[var(--cb-text-muted)] print:text-slate-500">
                  {learner.school} · {learner.grade}
                </span>
              </div>
              <p className="mt-1 text-sm font-semibold text-teal-700 dark:text-teal-300 print:text-teal-800">
                {dynamicHeadline}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[var(--cb-text-muted)] print:text-slate-600">
                {cvPreview.personalStatement}
              </p>
            </header>

            <div className="mt-6 grid gap-6 md:grid-cols-12">
              <div className="space-y-5 md:col-span-5">
                <div>
                  <h4 className="border-b border-[var(--cb-border)] pb-1 font-display text-xs font-bold uppercase tracking-wider text-[var(--cb-text-muted)]">
                    Academic Track
                  </h4>
                  <p className="mt-2 text-xs font-bold text-[var(--cb-text)]">
                    {learner.school || cvPreview.education.school || 'School not set yet'}
                  </p>
                  <p className="text-xs text-[var(--cb-text-muted)]">
                    {learner.grade || cvPreview.education.grade}
                  </p>
                  <ul className="mt-2 space-y-1 text-xs text-[var(--cb-text)]">
                    {dynamicSubjects.map((s) => (
                      <li key={s} className="flex items-start gap-1.5">
                        <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-teal-600 dark:text-teal-400" />
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="border-b border-[var(--cb-border)] pb-1 font-display text-xs font-bold uppercase tracking-wider text-[var(--cb-text-muted)]">
                    Verified Skills &amp; Competencies
                  </h4>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {dynamicSkills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md border border-[var(--cb-border)] bg-[var(--cb-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--cb-text)]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="border-b border-[var(--cb-border)] pb-1 font-display text-xs font-bold uppercase tracking-wider text-[var(--cb-text-muted)]">
                    Activities &amp; Honors
                  </h4>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[var(--cb-text)]">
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

              <div className="space-y-5 md:col-span-7">
                <div>
                  <h4 className="border-b border-[var(--cb-border)] pb-1 font-display text-xs font-bold uppercase tracking-wider text-[var(--cb-text-muted)]">
                    Applied Projects &amp; Builds
                  </h4>
                  <div className="mt-3 space-y-3">
                    {graduation.portfolioItems.map((item) => (
                      <div key={item.id} className="text-xs">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="font-display font-bold text-[var(--cb-text)]">
                            {item.title}
                          </p>
                          <span className="shrink-0 text-[11px] text-[var(--cb-text-muted)]">
                            {item.completedDate}
                          </span>
                        </div>
                        <p className="text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                          {item.careerPath} · {item.artifactType}
                        </p>
                        <p className="mt-1 leading-relaxed text-[var(--cb-text-muted)]">
                          {item.summary}
                        </p>
                      </div>
                    ))}

                    {completedSideProjects
                      .filter((m) => m.submittedReflection || m.submittedProjectUrl)
                      .map((mod) => (
                        <div key={mod.id} className="text-xs">
                          <p className="font-display font-bold text-[var(--cb-text)]">
                            {mod.title}
                          </p>
                          <p className="text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                            Skill Academy Build · {mod.careerTag}
                          </p>
                          {mod.submittedReflection && (
                            <p className="mt-1 text-[var(--cb-text-muted)]">
                              {mod.submittedReflection}
                            </p>
                          )}
                          {mod.submittedProjectUrl && (
                            <p className="mt-0.5 break-all text-[11px] text-teal-700 underline dark:text-teal-300">
                              {mod.submittedProjectUrl}
                            </p>
                          )}
                        </div>
                      ))}
                  </div>
                </div>

                <div>
                  <h4 className="border-b border-[var(--cb-border)] pb-1 font-display text-xs font-bold uppercase tracking-wider text-[var(--cb-text-muted)]">
                    Personal Direction Statement
                  </h4>
                  <p className="mt-2 text-xs italic text-[var(--cb-text-muted)]">
                    &ldquo;{discovery.intake.farFetchedDreams || 'Exploring my strengths and future possibilities step by step.'}&rdquo;
                  </p>
                  <p className="mt-2 text-[11px] text-[var(--cb-text-muted)]">
                    Mentorship Reference: {learner.mentorName} (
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
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-3.5">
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
                      ? 'bg-teal-600 text-white shadow-xs'
                      : 'bg-[var(--cb-surface)] text-[var(--cb-text-muted)] ring-1 ring-[var(--cb-border)] hover:text-[var(--cb-text)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[var(--cb-text)]">
              <input
                type="checkbox"
                checked={onlyActiveAligned}
                onChange={(e) => setOnlyActiveAligned(e.target.checked)}
                className="h-4 w-4 rounded accent-teal-600"
              />
              <span>
                Filter to active career paths (
                {activeCareers.map((c) => c.title).join(', ') || 'All'})
              </span>
            </label>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {filteredOpportunities.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-teal-800 dark:bg-teal-500/20 dark:text-teal-200">
                        <Award className="h-3 w-3" />
                        {CATEGORY_LABELS[item.category]}
                      </span>
                      <h3 className="mt-1.5 font-display text-base font-bold text-[var(--cb-text)]">
                        {item.name}
                      </h3>
                      <p className="text-xs font-medium text-[var(--cb-text-muted)]">
                        {item.provider} · {item.field}
                      </p>
                    </div>

                    <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-1 font-display text-xs font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                      {item.matchPercentage}% Fit
                    </span>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-[var(--cb-text-muted)]">
                    {item.eligibilityHighlight}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-[var(--cb-text-muted)]">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                      {item.location}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
                      Deadline: {item.deadline}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--cb-border)] pt-3">
                  <span className="text-xs font-bold text-[var(--cb-text)]">
                    {item.awardValue}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleBursarySaved(item.id)}
                    className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                      item.saved
                        ? 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/20 dark:text-amber-200'
                        : 'border-[var(--cb-border)] bg-[var(--cb-surface)] text-[var(--cb-text-muted)] hover:text-[var(--cb-text)]'
                    }`}
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    {item.saved ? 'Saved to Shortlist' : 'Save Opportunity'}
                  </button>
                </div>
              </article>
            ))}

            {filteredOpportunities.length === 0 && (
              <div className="col-span-full rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-6 text-center text-xs text-[var(--cb-text-muted)]">
                No opportunities match the current filter. Try unchecking &ldquo;Filter to active career paths&rdquo; or switching categories.
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
