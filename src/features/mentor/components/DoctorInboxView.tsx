import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  Inbox,
  MessageSquare,
  Send,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { useMockStore } from '../../../shared/store/mockStore';
import {
  MentorHandoffStatus,
  MentorSessionMode,
} from '../../../shared/types/ecr';

type StatusFilter = 'all' | MentorHandoffStatus;

const STATUS_LABELS: Record<MentorHandoffStatus, string> = {
  pending: 'Awaiting Reply',
  in_conversation: 'In Conversation',
  scheduled: 'Scheduled',
  resolved: 'Resolved',
};

const STATUS_BADGE_CLASSES: Record<MentorHandoffStatus, string> = {
  pending:
    'border-amber-300/70 bg-amber-50 text-amber-900 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200',
  in_conversation:
    'border-teal-300/70 bg-teal-50 text-teal-900 dark:border-teal-400/35 dark:bg-teal-500/15 dark:text-teal-200',
  scheduled:
    'border-emerald-300/70 bg-emerald-50 text-emerald-900 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200',
  resolved:
    'border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-[var(--cb-text-muted)]',
};

const QUICK_REPLIES = [
  {
    label: 'Reassure subject choice',
    text: 'You do not need to lock in a forever job today — let’s look at which subjects keep both of your favorite directions open calmly.',
  },
  {
    label: 'Offer 1-on-1 call',
    text: 'I would love to walk through this together live. I’ve reviewed your summary from Dr Who’s-Who AI — let’s pick a 20-minute slot that suits you.',
  },
  {
    label: 'Family conversation tips',
    text: 'It’s completely normal for parents to focus on stability while you focus on curiosity. I can prepare a simple side-by-side career comparison you can share with them.',
  },
];

export const DoctorInboxView: React.FC = () => {
  const {
    mentorRequests,
    mentorCaseload,
    ecr,
    selectCaseloadStudent,
    sendMentorReply,
    scheduleMentorSession,
    updateMentorRequestStatus,
    setActiveSection,
  } = useMockStore();

  const requests = mentorRequests ?? [];
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [selectedId, setSelectedId] = useState<string>(() => {
    const matchActive = requests.find((r) => r.studentId === ecr.learner.id);
    return matchActive?.id ?? requests[0]?.id ?? '';
  });
  const [mobileShowDetail, setMobileShowDetail] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [showAiSummary, setShowAiSummary] = useState(true);
  const [showScheduler, setShowScheduler] = useState(false);
  const [schedDate, setSchedDate] = useState('2027-01-12');
  const [schedTime, setSchedTime] = useState('15:30');
  const [schedMode, setSchedMode] = useState<MentorSessionMode>('Video Call');

  const filteredRequests = useMemo(() => {
    if (filter === 'all') return requests;
    return requests.filter((r) => r.status === filter);
  }, [requests, filter]);

  const activeRequest =
    requests.find((r) => r.id === selectedId) ?? filteredRequests[0] ?? requests[0];

  const activeStudentRecord = useMemo(() => {
    if (!activeRequest) return null;
    if (ecr.learner.id === activeRequest.studentId) return ecr;
    return (
      (mentorCaseload ?? []).find((c) => c.id === activeRequest.studentId)?.ecr ?? null
    );
  }, [activeRequest, ecr, mentorCaseload]);

  const handleSelectRequest = (reqId: string, studentId: string) => {
    setSelectedId(reqId);
    selectCaseloadStudent(studentId);
    setShowScheduler(false);
    setMobileShowDetail(true);
  };

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRequest || !replyText.trim()) return;
    sendMentorReply(activeRequest.id, replyText);
    setReplyText('');
  };

  const handleConfirmSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRequest || !schedDate || !schedTime) return;
    scheduleMentorSession(activeRequest.id, {
      date: schedDate,
      time: schedTime,
      mode: schedMode,
    });
    setShowScheduler(false);
  };

  const handleOpenStudentEcr = () => {
    if (!activeRequest) return;
    selectCaseloadStudent(activeRequest.studentId);
    setActiveSection('discovery');
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <section className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-4 shadow-2xs sm:p-5">
        <div className="flex flex-col justify-between gap-3.5 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-300/60 bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-800 sm:px-3 sm:py-1 sm:text-xs dark:border-teal-500/35 dark:bg-teal-500/15 dark:text-teal-200">
              <Inbox className="h-3.5 w-3.5" />
              AI → Human Mentor Handoff Inbox
            </span>
            <h1 className="mt-2 font-display text-lg font-bold text-[var(--cb-text)] sm:text-2xl">
              Human Mentor Requests &amp; Messages
            </h1>
            <p className="mt-1 text-xs text-[var(--cb-text-muted)] sm:text-sm">
              Students who opted to talk with a real Career Doctor instead of Dr Who&apos;s-Who AI.
            </p>
          </div>

          <div className="flex flex-nowrap gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
            {(
              [
                ['all', `All (${requests.length})`],
                ['pending', 'Awaiting Reply'],
                ['in_conversation', 'Active'],
                ['scheduled', 'Scheduled'],
                ['resolved', 'Resolved'],
              ] as [StatusFilter, string][]
            ).map(([value, label]) => {
              const active = filter === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => setFilter(value)}
                  className={`min-h-[36px] shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-teal-700 text-white shadow-2xs'
                      : 'border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-[var(--cb-text-muted)] hover:border-teal-400 hover:text-[var(--cb-text)]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Responsive Master-Detail Workspace */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left List Pane (hidden on mobile when reading a thread) */}
        <section
          aria-label="Incoming mentor requests"
          className={`min-w-0 space-y-2.5 lg:col-span-4 ${
            mobileShowDetail ? 'hidden lg:block' : 'block'
          }`}
        >
          {filteredRequests.length === 0 ? (
            <div className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-6 text-center text-xs text-[var(--cb-text-muted)]">
              No mentor requests in this filter right now.
            </div>
          ) : (
            filteredRequests.map((req) => {
              const isSelected = activeRequest?.id === req.id;
              return (
                <button
                  key={req.id}
                  type="button"
                  onClick={() => handleSelectRequest(req.id, req.studentId)}
                  className={`flex w-full flex-col gap-2 rounded-2xl border p-4 text-left transition ${
                    isSelected
                      ? 'border-teal-500 bg-teal-50/70 ring-1 ring-teal-500/30 dark:border-teal-400 dark:bg-teal-500/15'
                      : 'border-[var(--cb-border)] bg-[var(--cb-surface)] hover:border-teal-400/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-xs font-bold text-white">
                        {req.avatarInitials}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-bold text-[var(--cb-text)]">
                          {req.studentName}
                        </p>
                        <p className="truncate text-[11px] text-[var(--cb-text-muted)]">
                          {req.grade} · {req.requestedAt}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${STATUS_BADGE_CLASSES[req.status]}`}
                    >
                      {STATUS_LABELS[req.status]}
                    </span>
                  </div>

                  <p className="line-clamp-2 text-xs font-semibold text-[var(--cb-text)]">
                    {req.topic}
                  </p>
                  <p className="line-clamp-2 text-[11px] text-[var(--cb-text-muted)]">
                    {req.reasonForHumanMentor}
                  </p>
                </button>
              );
            })
          )}
        </section>

        {/* Right Thread & Scheduling Pane */}
        <section
          aria-label="Mentor request conversation"
          className={`min-w-0 lg:col-span-8 ${
            mobileShowDetail ? 'block' : 'hidden lg:block'
          }`}
        >
          {activeRequest ? (
            <div className="flex flex-col rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] shadow-2xs">
              {/* Detail Top Bar */}
              <div className="border-b border-[var(--cb-border)] p-4 sm:p-5">
                <button
                  type="button"
                  onClick={() => setMobileShowDetail(false)}
                  className="mb-3 inline-flex items-center gap-1.5 rounded-lg border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3 py-1.5 text-xs font-semibold text-[var(--cb-text)] lg:hidden"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Requests
                </button>

                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-lg font-bold text-[var(--cb-text)]">
                        {activeRequest.studentName}
                      </h2>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${STATUS_BADGE_CLASSES[activeRequest.status]}`}
                      >
                        {STATUS_LABELS[activeRequest.status]}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--cb-text-muted)]">
                      {activeRequest.grade} · {activeRequest.school} · Prefers{' '}
                      <strong className="text-[var(--cb-text)]">
                        {activeRequest.preferredMode}
                      </strong>
                    </p>
                    <p className="mt-2 text-sm font-semibold text-[var(--cb-text)]">
                      {activeRequest.topic}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowScheduler((prev) => !prev)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-teal-400/60 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 transition hover:bg-teal-100 dark:bg-teal-500/15 dark:text-teal-200"
                    >
                      <CalendarClock className="h-3.5 w-3.5" />
                      <span>
                        {activeRequest.scheduledSession ? 'Reschedule' : 'Schedule Call'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleOpenStudentEcr}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3 py-1.5 text-xs font-semibold text-[var(--cb-text)] transition hover:border-teal-400"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>Open Full ECR</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        updateMentorRequestStatus(
                          activeRequest.id,
                          activeRequest.status === 'resolved'
                            ? 'in_conversation'
                            : 'resolved'
                        )
                      }
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3 py-1.5 text-xs font-semibold text-[var(--cb-text)] transition hover:border-teal-400"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>
                        {activeRequest.status === 'resolved' ? 'Reopen' : 'Mark Resolved'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Emotional Snapshot Pills */}
                {activeStudentRecord && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-lg bg-[var(--cb-surface-alt)] px-2.5 py-1 font-semibold text-amber-700 dark:text-amber-300">
                      Anxiety {activeStudentRecord.discovery.emotionalMapping.anxietyLevel}/10
                    </span>
                    <span className="rounded-lg bg-[var(--cb-surface-alt)] px-2.5 py-1 font-semibold text-emerald-700 dark:text-emerald-300">
                      Confidence {activeStudentRecord.discovery.emotionalMapping.confidenceLevel}/10
                    </span>
                    <span className="rounded-lg bg-[var(--cb-surface-alt)] px-2.5 py-1 font-semibold text-teal-700 dark:text-teal-300">
                      Clarity {activeStudentRecord.discovery.emotionalMapping.clarityLevel}/10
                    </span>
                    {activeRequest.scheduledSession && (
                      <span className="rounded-lg border border-emerald-300/60 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-200">
                        Booked: {activeRequest.scheduledSession.date} ·{' '}
                        {activeRequest.scheduledSession.time} ({activeRequest.scheduledSession.mode})
                      </span>
                    )}
                  </div>
                )}

                {/* Collapsible AI Handoff Context */}
                <div className="mt-3.5 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-3">
                  <button
                    type="button"
                    onClick={() => setShowAiSummary((v) => !v)}
                    className="flex w-full items-center justify-between gap-2 text-left text-xs font-bold text-[var(--cb-text)]"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                      Dr Who&apos;s-Who AI Handoff Brief
                    </span>
                    {showAiSummary ? (
                      <ChevronUp className="h-4 w-4 text-[var(--cb-text-muted)]" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-[var(--cb-text-muted)]" />
                    )}
                  </button>
                  {showAiSummary && (
                    <p className="mt-2 text-xs leading-relaxed text-[var(--cb-text-muted)]">
                      {activeRequest.aiHandoffSummary}
                    </p>
                  )}
                </div>

                {/* Inline Session Scheduler */}
                {showScheduler && (
                  <form
                    onSubmit={handleConfirmSchedule}
                    className="mt-3.5 rounded-xl border border-teal-400/50 bg-teal-50/50 p-3.5 dark:bg-teal-500/10"
                  >
                    <p className="text-xs font-bold text-[var(--cb-text)]">
                      Schedule 1-on-1 Human Mentor Session
                    </p>
                    <div className="mt-2.5 grid gap-2.5 sm:grid-cols-3">
                      <label className="block text-[11px] font-semibold text-[var(--cb-text-muted)]">
                        Date
                        <input
                          type="date"
                          required
                          value={schedDate}
                          onChange={(e) => setSchedDate(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-[var(--cb-border)] bg-[var(--cb-surface)] px-2.5 py-2 text-xs text-[var(--cb-text)] outline-none focus:border-teal-500"
                        />
                      </label>
                      <label className="block text-[11px] font-semibold text-[var(--cb-text-muted)]">
                        Time
                        <input
                          type="time"
                          required
                          value={schedTime}
                          onChange={(e) => setSchedTime(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-[var(--cb-border)] bg-[var(--cb-surface)] px-2.5 py-2 text-xs text-[var(--cb-text)] outline-none focus:border-teal-500"
                        />
                      </label>
                      <label className="block text-[11px] font-semibold text-[var(--cb-text-muted)]">
                        Session Mode
                        <select
                          value={schedMode}
                          onChange={(e) =>
                            setSchedMode(e.target.value as MentorSessionMode)
                          }
                          className="mt-1 w-full rounded-lg border border-[var(--cb-border)] bg-[var(--cb-surface)] px-2.5 py-2 text-xs text-[var(--cb-text)] outline-none focus:border-teal-500"
                        >
                          <option value="Video Call">Video Call</option>
                          <option value="Audio Call">Audio Call</option>
                          <option value="Async Message">Async Message</option>
                        </select>
                      </label>
                    </div>
                    <div className="mt-3 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowScheduler(false)}
                        className="rounded-lg border border-[var(--cb-border)] bg-[var(--cb-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--cb-text-muted)]"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                      >
                        Confirm Booking
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Message Thread */}
              <div className="max-h-[420px] space-y-3 overflow-y-auto p-4 sm:p-5">
                {activeRequest.messages.map((msg) => {
                  const isMentor = msg.sender === 'mentor';
                  const isAi = msg.sender === 'ai_handoff';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        isMentor ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div
                        className={`max-w-[92%] rounded-2xl border px-4 py-3 text-xs leading-relaxed sm:max-w-[82%] ${
                          isMentor
                            ? 'border-teal-600 bg-teal-700 text-white'
                            : isAi
                            ? 'border-dashed border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-[var(--cb-text-muted)]'
                            : 'border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-[var(--cb-text)]'
                        }`}
                      >
                        <div className="mb-1 flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider opacity-80">
                          {isMentor ? (
                            <UserCheck className="h-3 w-3" />
                          ) : isAi ? (
                            <Sparkles className="h-3 w-3" />
                          ) : (
                            <MessageSquare className="h-3 w-3" />
                          )}
                          <span>{msg.authorName}</span>
                          <span>· {msg.timestamp}</span>
                        </div>
                        <p>{msg.text}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Quick-Insert Templates & Composer */}
              <div className="border-t border-[var(--cb-border)] bg-[var(--cb-surface-alt)]/50 p-4 sm:p-5">
                <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-[var(--cb-text-muted)]">
                    Quick templates:
                  </span>
                  {QUICK_REPLIES.map((tpl) => (
                    <button
                      key={tpl.label}
                      type="button"
                      onClick={() => setReplyText(tpl.text)}
                      className="rounded-full border border-[var(--cb-border)] bg-[var(--cb-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--cb-text)] transition hover:border-teal-400 hover:text-teal-700 dark:hover:text-teal-300"
                    >
                      + {tpl.label}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleSendReply} className="flex flex-col gap-2 sm:flex-row">
                  <textarea
                    rows={2}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={`Write a calm, encouraging reply to ${activeRequest.studentName}...`}
                    className="min-w-0 flex-1 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-3 text-xs text-[var(--cb-text)] placeholder:text-[var(--cb-text-muted)] outline-none focus:border-teal-500 sm:text-sm"
                  />
                  <button
                    type="submit"
                    disabled={!replyText.trim()}
                    className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-45 sm:self-end"
                  >
                    <Send className="h-4 w-4" />
                    <span>Send Reply</span>
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-8 text-center text-sm text-[var(--cb-text-muted)]">
              Select a student request to inspect the AI handoff summary and reply directly.
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
