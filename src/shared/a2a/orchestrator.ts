import type {
  CareerPossibilityReport,
  CareerToolkit,
  ElectronicCareerRecord,
  PrivateClinicalNote,
  PulseCheckRecord,
  SubjectRecommendation,
} from '../types/ecr';
import { getActiveA2ATransport } from './transports';
import type {
  A2AArtifact,
  A2ATask,
  AiDoctorGuidanceCard,
  LearnerEvidenceEntry,
} from './types';

/**
 * HARD YOUTH-SAFETY & ROLE-ISOLATION BOUNDARY:
 * Strips every doctor_only artifact (private clinical notes, risk tags, internal A2A traces)
 * before any payload reaches Learner UI state or Dr Who's-Who chat context.
 */
export function filterLearnerSafeArtifacts(
  artifacts: A2AArtifact[]
): A2AArtifact[] {
  return artifacts.filter((artifact) => artifact.audience === 'learner');
}

export function extractDoctorOnlyArtifacts(
  artifacts: A2AArtifact[]
): A2AArtifact[] {
  return artifacts.filter((artifact) => artifact.audience === 'doctor_only');
}

function getArtifactData<T>(
  artifacts: A2AArtifact[],
  artifactName: string,
  key: string
): T | undefined {
  const found = artifacts.find((a) => a.name === artifactName);
  if (!found) return undefined;
  const dataPart = found.parts.find((p) => p.type === 'data');
  if (!dataPart || dataPart.type !== 'data') return undefined;
  return dataPart.data[key] as T | undefined;
}

export interface DiscoveryA2AResult {
  learnerGuidance?: AiDoctorGuidanceCard;
  diagnosticSummary: string;
  synthesizedReports: CareerPossibilityReport[];
  doctorOnlyNotes: PrivateClinicalNote[];
  rootTask: A2ATask;
}

/**
 * Zone 1 -> Zone 2 A2A Orchestration:
 * Dr Who's-Who (ai-career-doctor) delegates to intake-wellbeing-analyst + career-diagnostician
 * using the student's raw, independent answers and voice note transcripts.
 */
export async function runDiscoveryA2AGather(
  ecr: ElectronicCareerRecord,
  evidenceLedger: LearnerEvidenceEntry[]
): Promise<DiscoveryA2AResult> {
  const transport = getActiveA2ATransport();
  const sessionId = `session-${ecr.learner.id}`;
  const now = new Date().toISOString();

  const [wellbeingTask, diagnosisTask] = await Promise.all([
    transport.sendTask({
      id: `task-wellbeing-${Date.now()}`,
      sessionId,
      agentId: 'intake-wellbeing-analyst',
      skillId: 'analyze-intake-wellbeing',
      message: {
        role: 'user',
        parts: [
          {
            type: 'text',
            text: `Analyze independent Zone 1 discovery answers for ${ecr.learner.preferredName}.`,
          },
          {
            type: 'data',
            data: {
              intake: ecr.discovery.intake,
              emotionalMapping: ecr.discovery.emotionalMapping,
              evidenceLedger,
            },
          },
        ],
      },
      metadata: { ecr, evidenceLedger },
    }),
    transport.sendTask({
      id: `task-diag-${Date.now() + 1}`,
      sessionId,
      agentId: 'career-diagnostician',
      skillId: 'synthesize-career-reports',
      message: {
        role: 'user',
        parts: [
          {
            type: 'text',
            text: `Synthesize 3-4 clean Career Possibility Reports from verbatim student answers.`,
          },
          {
            type: 'data',
            data: {
              intake: ecr.discovery.intake,
              evidenceLedger,
            },
          },
        ],
      },
      metadata: { ecr, evidenceLedger },
    }),
  ]);

  const learnerSafeWellbeing = filterLearnerSafeArtifacts(wellbeingTask.artifacts);
  const doctorOnlyWellbeing = extractDoctorOnlyArtifacts(wellbeingTask.artifacts);
  const learnerSafeDiagnosis = filterLearnerSafeArtifacts(diagnosisTask.artifacts);

  const learnerGuidance = getArtifactData<AiDoctorGuidanceCard>(
    learnerSafeWellbeing,
    'learner_discovery_guidance',
    'guidance'
  );
  const clinicalNote = getArtifactData<PrivateClinicalNote>(
    doctorOnlyWellbeing,
    'doctor_only_safety_note',
    'clinicalNote'
  );
  const synthesizedReports =
    getArtifactData<CareerPossibilityReport[]>(
      learnerSafeDiagnosis,
      'synthesized_career_reports',
      'reports'
    ) ?? [];
  const diagnosticSummary =
    getArtifactData<string>(
      learnerSafeDiagnosis,
      'synthesized_career_reports',
      'diagnosticSummary'
    ) ?? 'Personalized Career Village quests ready to explore.';

  const rootTask: A2ATask = {
    id: `task-root-discovery-${Date.now()}`,
    sessionId,
    agentId: 'ai-career-doctor',
    skillId: 'orchestrate-discovery',
    transportMode: wellbeingTask.transportMode,
    status: 'completed',
    summary: `Coordinated Wellbeing Analyst + Career Diagnostician → ${synthesizedReports.length} tailored paths.`,
    createdAt: now,
    updatedAt: new Date().toISOString(),
    artifacts: [...learnerSafeWellbeing, ...learnerSafeDiagnosis, ...doctorOnlyWellbeing],
    delegatedTasks: [wellbeingTask, diagnosisTask],
  };

  return {
    learnerGuidance,
    diagnosticSummary,
    synthesizedReports,
    doctorOnlyNotes: clinicalNote ? [clinicalNote] : [],
    rootTask,
  };
}

export interface PathPlanA2AResult {
  planSubtitle: string;
  subjectRecommendations: SubjectRecommendation[];
  task: A2ATask;
}

/**
 * Zone 2 -> Zone 3 A2A Orchestration:
 * Delegates chosen primary career paths to curriculum-architect.
 */
export async function runPathSelectionA2APlan(
  ecr: ElectronicCareerRecord,
  selectedCareerIds: string[],
  evidenceLedger: LearnerEvidenceEntry[]
): Promise<PathPlanA2AResult> {
  const transport = getActiveA2ATransport();
  const task = await transport.sendTask({
    id: `task-curr-${Date.now()}`,
    sessionId: `session-${ecr.learner.id}`,
    agentId: 'curriculum-architect',
    skillId: 'tailor-learning-plan',
    message: {
      role: 'user',
      parts: [
        {
          type: 'text',
          text: `Tailor 12-month Skill Academy subject recommendations for selected careers.`,
        },
        { type: 'data', data: { selectedCareerIds, evidenceLedger } },
      ],
    },
    metadata: { ecr, selectedCareerIds, evidenceLedger },
  });

  const learnerArtifacts = filterLearnerSafeArtifacts(task.artifacts);
  const planSubtitle =
    getArtifactData<string>(learnerArtifacts, 'tailored_learning_plan', 'planSubtitle') ??
    ecr.curriculum.planSubtitle;
  const subjectRecommendations =
    getArtifactData<SubjectRecommendation[]>(
      learnerArtifacts,
      'tailored_learning_plan',
      'subjectRecommendations'
    ) ?? ecr.curriculum.subjectRecommendations;

  return {
    planSubtitle,
    subjectRecommendations,
    task,
  };
}

export interface PulseCheckA2AResult {
  learnerGuidance?: AiDoctorGuidanceCard;
  doctorOnlyNotes: PrivateClinicalNote[];
  task: A2ATask;
}

/**
 * Zone 4 A2A Orchestration:
 * Processes independent Mood Pulse check-ins with strict safety isolation.
 */
export async function runPulseCheckA2AGuidance(
  ecr: ElectronicCareerRecord,
  pulse: PulseCheckRecord,
  evidenceLedger: LearnerEvidenceEntry[]
): Promise<PulseCheckA2AResult> {
  const transport = getActiveA2ATransport();
  const task = await transport.sendTask({
    id: `task-pulse-${Date.now()}`,
    sessionId: `session-${ecr.learner.id}`,
    agentId: 'mentor-opportunity-scout',
    skillId: 'guide-pulse-checkin',
    message: {
      role: 'user',
      parts: [
        {
          type: 'text',
          text: `Guide student after Mood Pulse check-in (${pulse.moodLabel}).`,
        },
        { type: 'data', data: { pulse, evidenceLedger } },
      ],
    },
    metadata: { ecr, pulse, evidenceLedger },
  });

  const learnerSafe = filterLearnerSafeArtifacts(task.artifacts);
  const doctorOnly = extractDoctorOnlyArtifacts(task.artifacts);

  const learnerGuidance = getArtifactData<AiDoctorGuidanceCard>(
    learnerSafe,
    'learner_checkin_guidance',
    'guidance'
  );
  const clinicalNote = getArtifactData<PrivateClinicalNote>(
    doctorOnly,
    'doctor_only_pulse_alert',
    'clinicalNote'
  );

  return {
    learnerGuidance,
    doctorOnlyNotes: clinicalNote ? [clinicalNote] : [],
    task,
  };
}

export interface ToolkitA2AResult {
  cvPreview?: CareerToolkit['cvPreview'];
  task: A2ATask;
}

/**
 * Zone 5 A2A Orchestration:
 * Synthesizes dynamic student CV preview from authentic profile + completed quests.
 */
export async function runToolkitA2ASynthesis(
  ecr: ElectronicCareerRecord,
  evidenceLedger: LearnerEvidenceEntry[]
): Promise<ToolkitA2AResult> {
  const transport = getActiveA2ATransport();
  const task = await transport.sendTask({
    id: `task-toolkit-${Date.now()}`,
    sessionId: `session-${ecr.learner.id}`,
    agentId: 'mentor-opportunity-scout',
    skillId: 'assemble-career-toolkit',
    message: {
      role: 'user',
      parts: [
        {
          type: 'text',
          text: `Assemble dynamic CV preview strictly from completed quests and profile.`,
        },
        { type: 'data', data: { evidenceLedger } },
      ],
    },
    metadata: { ecr, evidenceLedger },
  });

  const learnerSafe = filterLearnerSafeArtifacts(task.artifacts);
  const cvPreview = getArtifactData<CareerToolkit['cvPreview']>(
    learnerSafe,
    'synthesized_career_toolkit',
    'cvPreview'
  );

  return { cvPreview, task };
}
