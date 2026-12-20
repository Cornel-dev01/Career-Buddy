import React, { useState } from 'react';
import {
  CalendarClock,
  Video,
  MapPin,
  Check,
  HeartPulse,
  GitBranch,
  CheckSquare,
  Square,
  Sparkles,
  Clock,
} from 'lucide-react';
import {
  BOOKING_POINTS,
  PULSE_CHECK_POINTS,
  useMockStore,
} from '../../../shared/store/mockStore';
import { computeStageUnlocks } from '../../../shared/game/progressionEngine';
import { StatusBadge } from '../../../shared/components/StatusBadge';
import { PointRewardPill } from '../../../shared/components/PointRewardPill';

const BOOKING_SLOTS = [
  { date: '2026-12-03', time: '15:30 – 16:00', label: 'Thu, Dec 3 · 15:30' },
  { date: '2026-12-05', time: '10:00 – 10:30', label: 'Sat, Dec 5 · 10:00' },
  { date: '2026-12-10', time: '15:30 – 16:00', label: 'Thu, Dec 10 · 15:30' },
  { date: '2026-12-15', time: '16:00 – 16:30', label: 'Tue, Dec 15 · 16:00' },
];

const PULSE_MOODS = [
  'Grounded',
  'Quietly Hopeful',
  'Curious',
  'Stressed',
  'Overwhelmed',
];

export const LearnerCheckinsHub: React.FC = () => {
  const {
    ecr,
    rewards,
    role,
    aiDoctorSyncing,
    bookNextCheckin,
    submitPulseCheck,
    toggleConsultationActionItem,
  } = useMockStore();
  const { checkins, learner } = ecr;
  const unlocks = computeStageUnlocks(ecr, rewards, role);

  // Booking widget state
  const [selectedDate, setSelectedDate] = useState(
    checkins.nextScheduledSession.date
  );
  const [selectedTime, setSelectedTime] = useState(
    checkins.nextScheduledSession.time
  );
  const [mode, setMode] = useState<'Video Clinic' | 'In-Person Lab'>(
    checkins.nextScheduledSession.mode
  );
  const [agendaFocus, setAgendaFocus] = useState(
    checkins.nextScheduledSession.agendaFocus
  );
  const [bookingSaved, setBookingSaved] = useState(false);

  // Pulse check state
  const [pulseMood, setPulseMood] = useState(checkins.latestPulseCheck.moodLabel);
  const [pulseAnxiety, setPulseAnxiety] = useState(
    checkins.latestPulseCheck.anxiety
  );
  const [pulseConfidence, setPulseConfidence] = useState(
    checkins.latestPulseCheck.confidence
  );
  const [pulseNote, setPulseNote] = useState(checkins.latestPulseCheck.note);
  const [pulseSaved, setPulseSaved] = useState(false);

  const handleBookSession = (e: React.FormEvent) => {
    e.preventDefault();
    bookNextCheckin({
      date: selectedDate,
      time: selectedTime,
      mode,
      agendaFocus,
    });
    setBookingSaved(true);
    window.setTimeout(() => setBookingSaved(false), 2500);
  };

  const handlePulseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitPulseCheck({
      moodLabel: pulseMood,
      anxiety: pulseAnxiety,
      confidence: pulseConfidence,
      note: pulseNote,
    });
    setPulseSaved(true);
    window.setTimeout(() => setPulseSaved(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
                <CalendarClock className="h-3.5 w-3.5" />
                Stage 4 · Monthly Check-In Hub (/check-ins)
              </span>
              <StatusBadge status={checkins.status} />
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold text-slate-900">
              Your Monthly Check-In &amp; Roadmap Evolution
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-600">
              Schedule your next 30-minute consultation with {learner.mentorName}, log a quick pre-session Pulse Check, and see how your roadmap evolved over the year.
            </p>
          </div>

          <div className="rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-xs">
            <p className="font-bold uppercase tracking-wider text-teal-800">
              Confirmed Slot
            </p>
            <p className="mt-1 font-display text-sm font-bold text-slate-900">
              {checkins.nextScheduledSession.date
                ? `${checkins.nextScheduledSession.date} · ${checkins.nextScheduledSession.time}`
                : 'No session booked yet'}
            </p>
            <p className="mt-0.5 text-teal-900">
              {checkins.nextScheduledSession.mode}
            </p>
          </div>
        </div>
      </section>

      {/* Booking Widget + Pre-Session Pulse Check */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Booking Widget */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <Video className="h-5 w-5 text-teal-700" />
              <h2 className="font-display text-lg font-bold text-slate-900">
                Book Next 30-Min Consultation
              </h2>
            </div>
            <PointRewardPill
              points={BOOKING_POINTS}
              earned={rewards.rewardedTaskIds.includes('booking:next-checkin')}
            />
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Pick a calm time slot after school or on Saturday morning.
          </p>

          <form onSubmit={handleBookSession} className="mt-4 space-y-4">
            <div>
              <p className="text-xs font-semibold text-slate-700">
                Available 30-Min Slots
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {BOOKING_SLOTS.map((slot) => {
                  const active =
                    selectedDate === slot.date && selectedTime === slot.time;
                  return (
                    <button
                      key={slot.label}
                      type="button"
                      onClick={() => {
                        setSelectedDate(slot.date);
                        setSelectedTime(slot.time);
                      }}
                      className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                        active
                          ? 'border-teal-600 bg-teal-50 text-teal-950 ring-1 ring-teal-500/20'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
                      }`}
                    >
                      {slot.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-2 text-xs">
              {(['Video Clinic', 'In-Person Lab'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border py-2 font-semibold transition ${
                    mode === m
                      ? 'border-teal-500 bg-teal-50 text-teal-900 dark:border-teal-400 dark:bg-teal-500/15 dark:text-teal-100'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {m === 'Video Clinic' ? (
                    <Video className="h-3.5 w-3.5" />
                  ) : (
                    <MapPin className="h-3.5 w-3.5" />
                  )}
                  {m}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                What would you like to focus on?
              </label>
              <textarea
                rows={2}
                value={agendaFocus}
                onChange={(e) => setAgendaFocus(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-800 outline-none focus:border-teal-500 focus:bg-white"
              />
            </div>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-teal-800"
            >
              {bookingSaved ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Consultation Booked &amp; Synced!</span>
                </>
              ) : (
                <>
                  <Clock className="h-4 w-4" />
                  <span>Confirm 30-Min Consultation</span>
                </>
              )}
            </button>
          </form>
        </section>

        {/* Pre-Session Pulse Check */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <HeartPulse className="h-5 w-5 text-teal-600 dark:text-teal-400" />
              <h2 className="font-display text-lg font-bold text-slate-900">
                Pre-Session Pulse Check
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <PointRewardPill
                points={PULSE_CHECK_POINTS}
                earned={rewards.rewardedTaskIds.includes('pulse-check:pre-session')}
              />
              <span className="text-[11px] text-slate-500">
                {checkins.latestPulseCheck.submittedAt}
              </span>
            </div>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Share how you feel in your own words so {learner.companionName || 'Dr. Hoot'} · your AI Career Doctor can pace your quests gently.
          </p>

          <form onSubmit={handlePulseSubmit} className="mt-4 space-y-4">
            <div>
              <p className="text-xs font-semibold text-slate-700">Current Mood</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {PULSE_MOODS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPulseMood(m)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                      pulseMood === m
                        ? 'border-teal-600 bg-teal-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={pulseMood}
                onChange={(e) => setPulseMood(e.target.value)}
                placeholder="Or describe your mood in your own words..."
                className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 outline-none focus:border-teal-500 focus:bg-white"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-3">
                <div className="flex justify-between text-xs font-bold">
                  <span>Anxiety</span>
                  <span className="text-amber-900">{pulseAnxiety}/10</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={pulseAnxiety}
                  onChange={(e) => setPulseAnxiety(Number(e.target.value))}
                  className="mt-2 w-full accent-amber-600"
                />
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3">
                <div className="flex justify-between text-xs font-bold">
                  <span>Confidence</span>
                  <span className="text-emerald-900">{pulseConfidence}/10</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={pulseConfidence}
                  onChange={(e) => setPulseConfidence(Number(e.target.value))}
                  className="mt-2 w-full accent-emerald-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Quick Note for {learner.mentorName}
              </label>
              <textarea
                rows={2}
                value={pulseNote}
                onChange={(e) => setPulseNote(e.target.value)}
                placeholder="Anything exciting or stressful on your mind this week..."
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-800 outline-none focus:border-teal-500 focus:bg-white"
              />
            </div>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-teal-700"
            >
              {pulseSaved ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Pulse Check Saved &amp; Sent to AI Career Doctor!</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Save Pre-Session Pulse Check</span>
                </>
              )}
            </button>
          </form>

          {(aiDoctorSyncing || checkins.aiCheckinGuidance) && (
            <div className="mt-4 rounded-xl border border-teal-200 bg-teal-50/70 p-3.5 text-xs">
              <p className="font-game text-[11px] font-bold uppercase tracking-wider text-teal-700">
                {learner.companionName || 'Dr. Hoot'} · AI Career Doctor Note
              </p>
              {aiDoctorSyncing ? (
                <p className="mt-1 text-slate-600">Listening to your Pulse Check...</p>
              ) : (
                <>
                  <p className="mt-1 font-bold text-slate-900">
                    {checkins.aiCheckinGuidance?.headline}
                  </p>
                  <p className="mt-0.5 leading-relaxed text-slate-700">
                    {checkins.aiCheckinGuidance?.message}
                  </p>
                </>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Roadmap Evolution Timeline (activates once Zone 3 Skill Academy unlocks) */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <GitBranch className="h-5 w-5 text-teal-700" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              How Your Roadmap Evolved
              {checkins.roadmapVersions.length > 0
                ? ` (${checkins.roadmapVersions[0]?.version} → ${
                    checkins.roadmapVersions[checkins.roadmapVersions.length - 1]?.version
                  })`
                : ''}
            </h2>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
            {unlocks.roadmapEvolutionUnlocked
              ? `${checkins.roadmapVersions.length} Living Versions`
              : 'Unlocks at Zone 3 · Skill Academy'}
          </span>
        </div>

        {!unlocks.roadmapEvolutionUnlocked ? (
          <p className="mt-3 rounded-xl border border-teal-200/70 bg-teal-50/50 p-4 text-xs text-slate-700">
            Mood Pulse &amp; Mentor Booking are unlocked early so support is always open to you! Roadmap Evolution Quests activate once you pick your first career path in Zone 2 and enter Skill Academy.
          </p>
        ) : checkins.roadmapVersions.length === 0 ? (
          <p className="mt-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs text-slate-600">
            Your Roadmap Evolution timeline will record every course-correction and milestone refinement as you progress through Skill Academy.
          </p>
        ) : (
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {checkins.roadmapVersions.map((ver) => (
              <div
                key={ver.version}
                className={`rounded-2xl border p-4 text-xs ${
                  ver.changeType === 'course_correction'
                    ? 'border-teal-300 bg-teal-50/50 dark:border-teal-500/40 dark:bg-teal-500/15'
                    : ver.changeType === 'refinement'
                    ? 'border-teal-200 bg-teal-50/40'
                    : 'border-slate-200 bg-slate-50/70'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-teal-600 px-2.5 py-0.5 font-display text-[11px] font-bold text-white">
                    Version {ver.version.replace('v', '')}
                  </span>
                  <span className="text-[11px] text-slate-500">{ver.date}</span>
                </div>
                <h3 className="mt-2.5 font-display text-sm font-bold text-slate-900">
                  {ver.title}
                </h3>
                <p className="mt-1 leading-relaxed text-slate-600">{ver.summary}</p>
                <div className="mt-3 flex flex-wrap gap-1">
                  {ver.activeCareerTitles.map((t) => (
                    <span
                      key={t}
                      className="rounded-md bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 ring-1 ring-slate-200"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Past Check-Ins History (Learner View — Private Doctor Notes Strictly Hidden) */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-bold text-slate-900">
          Past 30-Min Check-In Timeline
        </h2>
        <div className="space-y-3">
          {checkins.consultations.map((session) => (
            <article
              key={session.id}
              className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-teal-50 px-2.5 py-0.5 font-semibold text-teal-800">
                    {session.monthLabel}
                  </span>
                  <span>{session.date}</span>
                  <span>· {session.durationMinutes} min</span>
                  <span>· {session.mode}</span>
                </div>
              </div>
              <h3 className="mt-1.5 font-display text-base font-bold text-slate-900">
                {session.sessionTitle}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                {session.sharedSummary}
              </p>

              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    Action Steps
                  </p>
                  <div className="mt-2 space-y-1.5">
                    {session.actionItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          toggleConsultationActionItem(session.id, item.id)
                        }
                        className="flex w-full items-start gap-2 text-left text-xs text-slate-700"
                      >
                        {item.done ? (
                          <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        ) : (
                          <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                        )}
                        <span className={item.done ? 'line-through opacity-70' : ''}>
                          {item.text}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-teal-100 bg-teal-50/50 p-3.5 text-xs">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-teal-800">
                    Your Takeaway
                  </p>
                  <p className="mt-2 italic text-teal-950">
                    &ldquo;{session.learnerReflection}&rdquo;
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
