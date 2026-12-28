import { CURATED_CAREER_DATABASE } from '../data/careerDatabase';
import type {
  CareerPossibilityReport,
  ElectronicCareerRecord,
  PrivateClinicalNote,
  PulseCheckRecord,
  SubjectRecommendation,
} from '../types/ecr';
import type {
  A2AArtifact,
  A2ATask,
  A2ATaskSendParams,
  AiDoctorGuidanceCard,
  LearnerEvidenceEntry,
} from './types';

export interface A2ATransport {
  readonly mode: 'local_dummy' | 'http_backend';
  sendTask(params: A2ATaskSendParams): Promise<A2ATask>;
}

const CAREER_SIGNAL_KEYWORDS: Record<string, string[]> = {
  'career-biomed-eng': [
    'bio',
    'health',
    'med',
    'doctor',
    'science',
    'robot',
    'arduino',
    'prosthetic',
    'help',
    'body',
    'hospital',
    'lab',
    'engineer',
  ],
  'career-ux-researcher': [
    'design',
    'art',
    'draw',
    'sketch',
    'people',
    'psych',
    'app',
    'game',
    'story',
    'video',
    'creative',
    'music',
    'ui',
    'ux',
  ],
  'career-clean-energy': [
    'climate',
    'earth',
    'solar',
    'energy',
    'math',
    'data',
    'nature',
    'green',
    'planet',
    'environment',
    'geography',
    'physics',
    'water',
  ],
  'career-clinical-psych': [
    'listen',
    'mental',
    'feel',
    'friend',
    'talk',
    'counsel',
    'mind',
    'empathy',
    'life orientation',
    'people',
    'care',
    'support',
    'write',
  ],
  'career-software-eng': [
    'code',
    'coding',
    'program',
    'computer',
    'tech',
    'game',
    'software',
    'it',
    'math',
    'build',
    'web',
    'ai',
    'cyber',
  ],
  'career-architect': [
    'build',
    'house',
    'city',
    'space',
    'art',
    'draw',
    'design',
    'math',
    'craft',
    '3d',
    'structure',
    'sketch',
    'engineering',
  ],
  'career-data-scientist': [
    'math',
    'stat',
    'number',
    'puzzle',
    'pattern',
    'science',
    'ai',
    'finance',
    'data',
    'accounting',
    'logic',
    'research',
  ],
  'career-digital-storyteller': [
    'film',
    'movie',
    'youtube',
    'story',
    'write',
    'music',
    'photo',
    'edit',
    'art',
    'drama',
    'media',
    'english',
    'animat',
  ],
};

function gatherRawStudentCorpus(
  ecr: ElectronicCareerRecord,
  evidenceLedger: LearnerEvidenceEntry[]
): { corpus: string; quotedSignals: string[] } {
  const { intake, emotionalMapping } = ecr.discovery;
  const signals: string[] = [];

  intake.hobbies.filter(Boolean).forEach((h) => signals.push(h));
  intake.favoriteSubjects.filter(Boolean).forEach((s) => signals.push(s));
  if (intake.farFetchedDreams.trim()) {
    signals.push(intake.farFetchedDreams.trim());
  }
  intake.roleModels.forEach((rm) => {
    if (rm.name.trim()) signals.push(rm.name.trim());
    if (rm.whyAdmired.trim()) signals.push(rm.whyAdmired.trim());
  });
  emotionalMapping.recordedHopes.filter(Boolean).forEach((h) => signals.push(h));

  // Include voice transcripts from both Stage 1 & Emotional Mapping
  Object.values(intake.voiceNotes ?? {}).forEach((clips) => {
    clips?.forEach((c) => {
      if (c.transcript?.trim()) signals.push(c.transcript.trim());
    });
  });
  Object.values(emotionalMapping.voiceNotes ?? {}).forEach((clips) => {
    clips?.forEach((c) => {
      if (c.transcript?.trim()) signals.push(c.transcript.trim());
    });
  });

  // Include any raw evidence ledger text
  evidenceLedger.forEach((e) => {
    if (e.rawText.trim()) signals.push(e.rawText.trim());
    e.voiceTranscripts?.forEach((t) => {
      if (t.trim()) signals.push(t.trim());
    });
  });

  const uniqueSignals = Array.from(new Set(signals)).slice(0, 12);
  return {
    corpus: uniqueSignals.join(' ').toLowerCase(),
    quotedSignals: uniqueSignals.slice(0, 4),
  };
}

function sanitizeCareerReportForStudent(
  template: CareerPossibilityReport,
  studentName: string,
  matchedWords: string[],
  score: number
): CareerPossibilityReport {
  const cloned = structuredClone(template);
  const firstName = studentName.trim().split(/\s+/)[0] || 'Explorer';
  const evidenceCitation =
    matchedWords.length > 0
      ? `your own answers about ${matchedWords
          .slice(0, 3)
          .map((w) => `"${w}"`)
          .join(', ')}`
      : `the curiosity and openness you shared in About Me`;

  return {
    ...cloned,
    matchScore: score,
    clinicalFitRationale: `Matched for ${firstName} by Dr Who's-Who · AI Career Doctor based on ${evidenceCitation}. Try a short mini-quest below to see how this path feels in real life.`,
    isShortlisted: false,
    isSelectedPath: false,
    assignedExplorationMicroTasks: cloned.assignedExplorationMicroTasks.map(
      (task) => ({
        ...task,
        status: 'not_started',
        learnerReflection: undefined,
        completedAt: undefined,
      })
    ),
  };
}

function buildLocalCareerMatches(
  ecr: ElectronicCareerRecord,
  evidenceLedger: LearnerEvidenceEntry[]
): { reports: CareerPossibilityReport[]; quotedSignals: string[] } {
  const { corpus, quotedSignals } = gatherRawStudentCorpus(ecr, evidenceLedger);
  const studentName = ecr.learner.preferredName || ecr.learner.name || 'Explorer';

  const scored = CURATED_CAREER_DATABASE.map((template, idx) => {
    const keywords = CAREER_SIGNAL_KEYWORDS[template.id] ?? [];
    const titleWords = `${template.title} ${template.cluster} ${template.keySkills.join(' ')}`
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 3);
    const allTokens = Array.from(new Set([...keywords, ...titleWords]));

    let hits = 0;
    const matchedSignals: string[] = [];

    for (const signal of quotedSignals) {
      const lowerSig = signal.toLowerCase();
      if (allTokens.some((tok) => lowerSig.includes(tok))) {
        matchedSignals.push(signal);
      }
    }
    for (const tok of allTokens) {
      if (corpus.includes(tok)) hits += 1;
    }

    const baseScore = 76 + Math.min(18, hits * 4) + ((idx * 3) % 5);
    return {
      template,
      hits,
      score: Math.min(96, baseScore),
      matchedSignals: matchedSignals.length > 0 ? matchedSignals : quotedSignals.slice(0, 2),
    };
  });

  scored.sort((a, b) => b.hits - a.hits || b.score - a.score);
  const top4 = scored.slice(0, 4).map((entry) =>
    sanitizeCareerReportForStudent(
      entry.template,
      studentName,
      entry.matchedSignals,
      entry.score
    )
  );

  return { reports: top4, quotedSignals };
}

/**
 * Local deterministic A2A transport (dummy data mode when no backend server is connected).
 * Preserves exact Google A2A Task/Message/Artifact contracts & audience tags.
 */
export class LocalA2ATransport implements A2ATransport {
  readonly mode = 'local_dummy' as const;

  async sendTask(params: A2ATaskSendParams): Promise<A2ATask> {
    const now = new Date().toISOString();
    const meta = params.metadata ?? {};
    const ecr = meta.ecr as ElectronicCareerRecord | undefined;
    const evidenceLedger = (meta.evidenceLedger as LearnerEvidenceEntry[]) ?? [];

    // Brief realistic async yield so UI shows calm AI Doctor progress state
    await new Promise((resolve) => window.setTimeout(resolve, 260));

    if (params.skillId === 'analyze-intake-wellbeing' && ecr) {
      const { intake, emotionalMapping } = ecr.discovery;
      const { quotedSignals } = gatherRawStudentCorpus(ecr, evidenceLedger);
      const firstName = ecr.learner.preferredName || 'Explorer';
      const isSparse =
        intake.hobbies.length === 0 &&
        intake.favoriteSubjects.length === 0 &&
        !intake.farFetchedDreams.trim();

      const highStress =
        emotionalMapping.anxietyLevel >= 7 ||
        /stress|scared|pressure|overwhelm|fail|anxious/i.test(
          `${emotionalMapping.selectedMood} ${emotionalMapping.recordedFears.join(' ')}`
        );

      const guidance: AiDoctorGuidanceCard = {
        headline: isSparse
          ? `Great start, ${firstName}! Your AI Career Doctor is ready whenever you want to add more.`
          : `Your Story Signals Are In, ${firstName}!`,
        message: isSparse
          ? `You unlocked Zone 2 (Career Village) with starter paths to explore! Whenever you feel ready, drop a few hobbies, subjects, or a voice note in About Me so I can sharpen your matches even further.`
          : `I listened closely to your own words${
              quotedSignals.length > 0
                ? ` — especially ${quotedSignals
                    .slice(0, 3)
                    .map((s) => `"${s}"`)
                    .join(', ')}`
                : ''
            }.${
              highStress
                ? ' I also noticed career decisions feel a bit heavy right now, so I opened Mentor Check-In early for you—no rush, one tiny step at a time.'
                : ' I have prepared fresh Career Village quests tailored around what genuinely excites you.'
            }`,
        quotedSignals,
        followUpPrompt: isSparse
          ? 'Optional next thought: What is one activity that makes time fly by for you?'
          : emotionalMapping.recordedHopes.length === 0
          ? 'Optional next thought: What is one small hope you have for your school year?'
          : undefined,
        updatedAt: now,
        transportMode: 'local_dummy',
      };

      const doctorNote: PrivateClinicalNote = {
        id: `a2a-pn-${Date.now()}`,
        createdAt: `${now.slice(0, 10)} ${now.slice(11, 16)}`,
        author: 'A2A · Intake & Wellbeing Analyst (Local Demo)',
        category: highStress ? 'Emotional Safety' : 'Discovery Intake',
        riskTag: emotionalMapping.anxietyLevel >= 8 ? 'moderate' : highStress ? 'watch' : 'low',
        content: highStress
          ? `Elevated career pressure detected (anxiety ${emotionalMapping.anxietyLevel}/10, mood "${emotionalMapping.selectedMood || 'unspecified'}"). Early Stage 4 support unlocked; recommend gentle low-stakes framing during next human mentor check-in.`
          : `Independent student intake captured ${quotedSignals.length} authentic signal(s) (${quotedSignals.join('; ') || 'brief starter entry'}). Confidence ${emotionalMapping.confidenceLevel}/10, clarity ${emotionalMapping.clarityLevel}/10.`,
      };

      const artifacts: A2AArtifact[] = [
        {
          id: `art-guidance-${Date.now()}`,
          name: 'learner_discovery_guidance',
          audience: 'learner',
          createdAt: now,
          parts: [{ type: 'data', data: { guidance } }],
        },
        {
          id: `art-clinical-${Date.now()}`,
          name: 'doctor_only_safety_note',
          audience: 'doctor_only',
          createdAt: now,
          parts: [{ type: 'data', data: { clinicalNote: doctorNote } }],
        },
      ];

      return {
        id: params.id,
        sessionId: params.sessionId,
        agentId: params.agentId,
        skillId: params.skillId,
        transportMode: 'local_dummy',
        status: 'completed',
        summary: `Analyzed ${quotedSignals.length} independent student signals (risk: ${doctorNote.riskTag}).`,
        createdAt: now,
        updatedAt: now,
        artifacts,
      };
    }

    if (params.skillId === 'synthesize-career-reports' && ecr) {
      const { reports, quotedSignals } = buildLocalCareerMatches(ecr, evidenceLedger);
      const firstName = ecr.learner.preferredName || 'Explorer';
      const summary =
        quotedSignals.length > 0
          ? `Synthesized ${reports.length} Career Possibility Reports for ${firstName} from authentic signals: ${quotedSignals.slice(0, 3).join(', ')}.`
          : `Synthesized ${reports.length} starter Career Possibility Reports for ${firstName} to begin low-stakes exploration.`;

      return {
        id: params.id,
        sessionId: params.sessionId,
        agentId: params.agentId,
        skillId: params.skillId,
        transportMode: 'local_dummy',
        status: 'completed',
        summary,
        createdAt: now,
        updatedAt: now,
        artifacts: [
          {
            id: `art-reports-${Date.now()}`,
            name: 'synthesized_career_reports',
            audience: 'learner',
            createdAt: now,
            parts: [
              {
                type: 'data',
                data: {
                  diagnosticSummary: summary,
                  reports,
                },
              },
            ],
          },
        ],
      };
    }

    if (params.skillId === 'tailor-learning-plan' && ecr) {
      const selectedIds = (meta.selectedCareerIds as string[]) ?? ecr.curriculum.selectedCareerIds;
      const chosenReports = ecr.diagnosis.reports.filter((r) =>
        selectedIds.includes(r.id)
      );
      const careerNames = chosenReports.map((r) => r.title);
      const subjectMap = new Map<string, SubjectRecommendation>();

      chosenReports.forEach((report) => {
        report.requiredHighSchoolSubjects.forEach((req, idx) => {
          const key = req.subject.toLowerCase();
          const existing = subjectMap.get(key);
          if (existing) {
            if (!existing.linkedCareers.includes(report.title)) {
              existing.linkedCareers.push(report.title);
            }
          } else {
            subjectMap.set(key, {
              id: `subj-a2a-${idx}-${key.replace(/[^a-z0-9]/g, '')}`,
              subject: req.subject,
              currentGrade: 'In Progress',
              targetGrade: req.targetGrade,
              stream: report.cluster,
              linkedCareers: [report.title],
              doctorGuidance: `Recommended by Dr Who's-Who · AI Career Doctor to keep ${report.title} doors open in ${ecr.learner.grade || 'high school'}.`,
              priority: req.importance === 'core' ? 'essential' : 'high_value',
            });
          }
        });
      });

      const planSubtitle =
        careerNames.length > 0
          ? `Tailored Skill Academy for ${careerNames.join(' + ')}`
          : '12-Month Personalized Career Exploration Plan';

      return {
        id: params.id,
        sessionId: params.sessionId,
        agentId: params.agentId,
        skillId: params.skillId,
        transportMode: 'local_dummy',
        status: 'completed',
        summary: `Aligned ${subjectMap.size} school subject targets for ${careerNames.join(', ') || 'selected paths'}.`,
        createdAt: now,
        updatedAt: now,
        artifacts: [
          {
            id: `art-plan-${Date.now()}`,
            name: 'tailored_learning_plan',
            audience: 'learner',
            createdAt: now,
            parts: [
              {
                type: 'data',
                data: {
                  planSubtitle,
                  subjectRecommendations: Array.from(subjectMap.values()),
                },
              },
            ],
          },
        ],
      };
    }

    if (params.skillId === 'guide-pulse-checkin' && ecr) {
      const pulse = meta.pulse as PulseCheckRecord;
      const firstName = ecr.learner.preferredName || 'Explorer';
      const needsGentlePace = pulse.anxiety >= 7 || /stress|overwhelm/i.test(pulse.moodLabel);

      const guidance: AiDoctorGuidanceCard = {
        headline: needsGentlePace
          ? `Thank you for being honest, ${firstName} — let's keep things light.`
          : `Awesome Pulse Check, ${firstName}!`,
        message: needsGentlePace
          ? `Feeling "${pulse.moodLabel}" (stress ${pulse.anxiety}/10) is a clear signal to take smaller bites this week.${
              pulse.note.trim() ? ` I noted your thought: "${pulse.note.trim()}".` : ''
            } Focus on just one short 15-minute quest and feel free to book a mentor chat whenever you'd like.`
          : `You checked in as "${pulse.moodLabel}" with ${pulse.confidence}/10 confidence.${
              pulse.note.trim() ? ` Love your note: "${pulse.note.trim()}".` : ''
            } Your Skill Academy roadmap is synced and ready for your next quest!`,
        quotedSignals: [pulse.moodLabel, pulse.note.trim()].filter(Boolean),
        updatedAt: now,
        transportMode: 'local_dummy',
      };

      const doctorNote: PrivateClinicalNote | null = needsGentlePace
        ? {
            id: `a2a-pulse-pn-${Date.now()}`,
            createdAt: `${now.slice(0, 10)} ${now.slice(11, 16)}`,
            author: 'A2A · Check-In Scout (Local Demo)',
            category: 'Emotional Safety',
            riskTag: pulse.anxiety >= 8 ? 'moderate' : 'watch',
            content: `Pre-session pulse check logged anxiety ${pulse.anxiety}/10, confidence ${pulse.confidence}/10 (${pulse.moodLabel}). Student note: "${pulse.note.trim() || 'none'}".`,
          }
        : null;

      const artifacts: A2AArtifact[] = [
        {
          id: `art-pulse-guide-${Date.now()}`,
          name: 'learner_checkin_guidance',
          audience: 'learner',
          createdAt: now,
          parts: [{ type: 'data', data: { guidance } }],
        },
      ];
      if (doctorNote) {
        artifacts.push({
          id: `art-pulse-doc-${Date.now()}`,
          name: 'doctor_only_pulse_alert',
          audience: 'doctor_only',
          createdAt: now,
          parts: [{ type: 'data', data: { clinicalNote: doctorNote } }],
        });
      }

      return {
        id: params.id,
        sessionId: params.sessionId,
        agentId: params.agentId,
        skillId: params.skillId,
        transportMode: 'local_dummy',
        status: 'completed',
        summary: `Processed Mood Pulse ("${pulse.moodLabel}", anxiety ${pulse.anxiety}/10).`,
        createdAt: now,
        updatedAt: now,
        artifacts,
      };
    }

    if (params.skillId === 'assemble-career-toolkit' && ecr) {
      const picked = ecr.diagnosis.reports.filter((r) => r.isSelectedPath);
      const focusCareers =
        picked.length > 0 ? picked : ecr.diagnosis.reports.slice(0, 2);
      const careerTitles = focusCareers.map((r) => r.title);
      const hobbies = ecr.discovery.intake.hobbies.filter(Boolean).slice(0, 3);
      const subjects = ecr.discovery.intake.favoriteSubjects.filter(Boolean);
      const completedModules = ecr.curriculum.growthPlanModules
        .filter((m) => m.status === 'completed')
        .map((m) => m.title);

      const headline =
        careerTitles.length > 0
          ? `${ecr.learner.grade || 'Student'} Explorer · ${careerTitles.join(' & ')} Track`
          : `${ecr.learner.grade || 'Student'} Career Buddy Explorer`;

      const personalStatement =
        hobbies.length > 0 || ecr.discovery.intake.farFetchedDreams.trim()
          ? `Curious ${ecr.learner.grade || 'high school'} learner at ${
              ecr.learner.school || 'my school'
            }${
              hobbies.length > 0 ? ` passionate about ${hobbies.join(', ')}` : ''
            }.${
              ecr.discovery.intake.farFetchedDreams.trim()
                ? ` Inspired by a bold goal: "${ecr.discovery.intake.farFetchedDreams.trim()}".`
                : ''
            }${
              careerTitles.length > 0
                ? ` Actively exploring ${careerTitles.join(' and ')} through hands-on Career Buddy quests.`
                : ''
            }`
          : `Motivated ${ecr.learner.grade || 'student'} learner building hands-on career readiness skills through Career Buddy quests.`;

      const competencies = Array.from(
        new Set([
          ...focusCareers.flatMap((c) => c.keySkills).slice(0, 4),
          ...hobbies.slice(0, 2),
        ])
      );

      return {
        id: params.id,
        sessionId: params.sessionId,
        agentId: params.agentId,
        skillId: params.skillId,
        transportMode: 'local_dummy',
        status: 'completed',
        summary: `Assembled dynamic CV toolkit from ${completedModules.length} completed modules and ${hobbies.length} hobbies.`,
        createdAt: now,
        updatedAt: now,
        artifacts: [
          {
            id: `art-toolkit-${Date.now()}`,
            name: 'synthesized_career_toolkit',
            audience: 'learner',
            createdAt: now,
            parts: [
              {
                type: 'data',
                data: {
                  cvPreview: {
                    headline,
                    personalStatement,
                    education: {
                      school: ecr.learner.school || 'School not added yet',
                      grade: ecr.learner.grade || 'Grade not added yet',
                      focusSubjects:
                        subjects.length > 0
                          ? subjects
                          : focusCareers
                              .flatMap((c) =>
                                c.requiredHighSchoolSubjects.map((s) => s.subject)
                              )
                              .slice(0, 4),
                    },
                    coreCompetencies:
                      competencies.length > 0
                        ? competencies
                        : ['Independent Self-Discovery', 'Career Exploration'],
                    activitiesAndAwards:
                      completedModules.length > 0
                        ? completedModules.slice(0, 4)
                        : ['Started Career Buddy Electronic Career Record'],
                  },
                },
              },
            ],
          },
        ],
      };
    }

    // Default generic local task response
    return {
      id: params.id,
      sessionId: params.sessionId,
      agentId: params.agentId,
      skillId: params.skillId,
      transportMode: 'local_dummy',
      status: 'completed',
      summary: `Completed local A2A task ${params.skillId}.`,
      createdAt: now,
      updatedAt: now,
      artifacts: [],
    };
  }
}

/**
 * Standard Google A2A JSON-RPC 2.0 HTTP transport.
 * Automatically activated when VITE_A2A_BACKEND_URL is configured; gracefully falls back
 * to LocalA2ATransport if the backend is offline or unreachable.
 */
export class HttpA2ATransport implements A2ATransport {
  readonly mode = 'http_backend' as const;
  private readonly fallback = new LocalA2ATransport();

  constructor(private readonly endpointUrl: string) {}

  async sendTask(params: A2ATaskSendParams): Promise<A2ATask> {
    try {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 8000);
      const response = await fetch(this.endpointUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: params.id,
          method: 'tasks/send',
          params: {
            id: params.id,
            sessionId: params.sessionId,
            message: params.message,
            metadata: {
              agentId: params.agentId,
              skillId: params.skillId,
              ...params.metadata,
            },
          },
        }),
      });
      window.clearTimeout(timeoutId);

      if (response.ok) {
        const payload = (await response.json()) as { result?: A2ATask };
        if (payload.result && Array.isArray(payload.result.artifacts)) {
          return {
            ...payload.result,
            transportMode: 'http_backend',
          };
        }
      }
    } catch {
      // Backend not connected yet — transparently use local dummy A2A engine
    }

    return this.fallback.sendTask(params);
  }
}

export function getActiveA2ATransport(): A2ATransport {
  const endpoint = import.meta.env.VITE_A2A_BACKEND_URL as string | undefined;
  if (endpoint && endpoint.trim().length > 0) {
    return new HttpA2ATransport(endpoint.trim());
  }
  return new LocalA2ATransport();
}
